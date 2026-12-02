import mongoose, { type ClientSession } from "mongoose";
import { maxCartVariants, maxLineQuantity, maxSavedLooks, maxWishlistProducts, type ShoppingList } from "../../shopping";
import { connectDatabase } from "../database";
import type { ShoppingIdentity } from "./identity";

type ShoppingDocument = ShoppingList & { owner: string; expiresAt?: Date };

export class ShoppingError extends Error {}

export function emptyList(): ShoppingList {
  return { cart: [], wishlist: [], looks: [], couponCode: "" };
}

async function getStore() {
  const connection = await connectDatabase();
  const store = connection.getClient().db(connection.name).collection<ShoppingDocument>("shoppinglists");
  return { connection, store };
}

type Store = Awaited<ReturnType<typeof getStore>>["store"];
let indexes: Promise<unknown> | undefined;

function ensureIndexes(store: Store) {
  indexes ??= store.createIndexes([
    { key: { owner: 1 }, name: "owner_1", unique: true },
    { key: { expiresAt: 1 }, name: "guest_expiry", expireAfterSeconds: 0 },
  ]).catch((error: unknown) => {
    indexes = undefined;
    throw error;
  });
  return indexes;
}

function validList(document: ShoppingDocument | null): ShoppingList {
  return document && (!document.expiresAt || document.expiresAt > new Date())
    ? { cart: document.cart, wishlist: document.wishlist, looks: document.looks ?? [], couponCode: document.couponCode ?? "" }
    : emptyList();
}

function mergeLists(account: ShoppingList, guest: ShoppingList) {
  for (const line of guest.cart) {
    const duplicate = account.cart.find((saved) => saved.productId === line.productId && saved.sku === line.sku);
    if (duplicate) {
      duplicate.quantity = Math.min(maxLineQuantity, duplicate.quantity + line.quantity);
    } else if (account.cart.length < maxCartVariants) {
      account.cart.push(line);
    }
  }

  account.wishlist = [...new Set([...account.wishlist, ...guest.wishlist])].slice(0, maxWishlistProducts);
  const lookIds = new Set(account.looks.map(({ id }) => id));
  account.looks = [...account.looks, ...guest.looks.filter(({ id }) => !lookIds.has(id))].slice(0, maxSavedLooks);
  account.couponCode ||= guest.couponCode;
  return account;
}

async function loadLists(store: Store, identity: ShoppingIdentity, session?: ClientSession) {
  const current = await store.findOne({ owner: identity.owner }, { session });
  const guest = identity.previousGuest
    ? await store.findOne({ owner: identity.previousGuest }, { session })
    : null;
  return { list: mergeLists(validList(current), validList(guest)), guest };
}

export async function readList(identity: ShoppingIdentity | null) {
  if (!identity) return emptyList();
  const { connection, store } = await getStore();
  // A snapshot keeps account and guest lists consistent while a write moves the guest data.
  if (identity.previousGuest) {
    return connection.transaction(async (session) => (await loadLists(store, identity, session)).list, {
      readConcern: { level: "snapshot" },
    });
  }
  return (await loadLists(store, identity)).list;
}

export async function changeList<T>(
  identity: ShoppingIdentity,
  update: (list: ShoppingList, session: ClientSession) => Promise<T>,
) {
  const { connection, store } = await getStore();
  await ensureIndexes(store);

  // First writes in two tabs can race to insert the same owner document.
  for (let attempt = 0; ; attempt++) {
    try {
      return await connection.transaction(async (session) => {
        const { list, guest } = await loadLists(store, identity, session);
        const result = await update(list, session);
        await store.updateOne(
          { owner: identity.owner },
          {
            $set: { ...list, ...(identity.expiresAt ? { expiresAt: identity.expiresAt } : {}) },
            $setOnInsert: { owner: identity.owner },
          },
          { upsert: true, session },
        );
        if (guest) await store.deleteOne({ _id: guest._id }, { session });
        return result;
      });
    } catch (error) {
      if (attempt >= 2 || !(error instanceof mongoose.mongo.MongoServerError)
        || error.code !== 11000 || error.keyPattern?.owner !== 1) throw error;
    }
  }
}
