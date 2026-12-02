import { createHash } from "node:crypto";
import type { ClientSession } from "mongoose";
import { hasStock } from "../../catalogue";
import { maxCartVariants, maxLineQuantity, maxSavedLooks, maxWishlistProducts, type CartLine, type ShoppingList } from "../../shopping";
import { Product } from "../catalogue/models";
import { findPublicProductsByIds } from "../catalogue/queries";
import { type ShoppingIdentity } from "./identity";
import { changeList, readList, ShoppingError } from "./store";

export async function updateCart(identity: ShoppingIdentity, input: CartLine, operation: "add" | "set") {
  await changeList(identity, (list, session) => writeCartLine(list, input, operation, session));
}

export async function addOutfit(identity: ShoppingIdentity, lines: CartLine[]) {
  await changeList(identity, async (list, session) => {
    for (const line of lines) await writeCartLine(list, line, "add", session);
  });
}

async function writeCartLine(list: ShoppingList, input: CartLine, operation: "add" | "set", session: ClientSession) {
  const index = list.cart.findIndex(({ productId, sku }) => productId === input.productId && sku === input.sku);
  if (input.quantity === 0) {
    if (index >= 0) list.cart.splice(index, 1);
    return;
  }

  const quantity = input.quantity + (operation === "add" && index >= 0 ? list.cart[index].quantity : 0);
  if (quantity > maxLineQuantity) throw new ShoppingError("Choose up to 99 units per variant.");
  if (index < 0 && list.cart.length >= maxCartVariants) throw new ShoppingError("Your cart has room for up to 40 different variants.");

  const product = await Product.findOne({ _id: input.productId, status: "active" }).select("variants").session(session).lean();
  const variant = product?.variants.find((item) => item.sku === input.sku && !item.archived);
  if (!variant?.stock) throw new ShoppingError("This size and colour is currently unavailable.");
  if (quantity > variant.stock) throw new ShoppingError("Only " + variant.stock + " available for this size and colour.");

  const line = { ...input, quantity };
  if (index < 0) {
    list.cart.push(line);
  } else {
    list.cart[index] = line;
  }
}

export async function updateWishlist(identity: ShoppingIdentity, productId: string, save: boolean) {
  await changeList(identity, async (list, session) => {
    if (!save) {
      list.wishlist = list.wishlist.filter((id) => id !== productId);
      return;
    }
    if (list.wishlist.includes(productId)) return;
    if (list.wishlist.length >= maxWishlistProducts) throw new ShoppingError("Your wishlist has room for up to 80 products.");
    if (!await activeProductExists(productId, session)) throw new ShoppingError("This product is currently unavailable.");
    list.wishlist.push(productId);
  });
}

function activeProductExists(productId: string, session: ClientSession) {
  return Product.exists({ _id: productId, status: "active" }).session(session);
}

export async function cartView(identity: ShoppingIdentity | null) {
  const { cart } = await readList(identity);
  return resolveCart(cart);
}

export async function resolveCart(cart: CartLine[], session?: ClientSession) {
  const products = await findPublicProductsByIds([...new Set(cart.map(({ productId }) => productId))], session);
  const byId = new Map(products.map((product) => [product.id, product]));

  const lines = cart.map((line) => {
    const product = byId.get(line.productId);
    const variant = product?.variants.find(({ sku, archived }) => sku === line.sku && !archived);
    const price = product ? product.salePrice ?? product.price : null;
    const stock = variant?.stock ?? 0;
    return { ...line, product, variant, price, stock, available: line.quantity <= stock };
  });

  const subtotal = lines.reduce((sum, line) => sum + (line.available ? (line.price ?? 0) * line.quantity : 0), 0);
  return { lines, subtotal };
}

export async function wishlistView(identity: ShoppingIdentity | null) {
  const { wishlist, looks } = await readList(identity);
  const products = await findPublicProductsByIds([...new Set([...wishlist, ...looks.flatMap((look) => look.products)])]);
  const byId = new Map(products.map((product) => [product.id, product]));
  return {
    saved: wishlist.map((productId) => ({ productId, product: byId.get(productId) })),
    looks: looks.map((look) => ({ ...look, catalogue: look.products.flatMap((id) => {
      const product = byId.get(id);
      return product ? [product] : [];
    }) })),
  };
}

export async function saveLook(identity: ShoppingIdentity, ids: string[]) {
  const id = createHash("sha256").update([...ids].sort().join(":")).digest("hex");
  await changeList(identity, async (list, session) => {
    if (list.looks.some((look) => look.id === id)) return;
    if (list.looks.length >= maxSavedLooks) throw new ShoppingError("Your wishlist has room for up to 20 saved looks.");

    const catalogue = await findPublicProductsByIds(ids, session);
    const source = catalogue.find((item) => item.id === ids[0]);
    if (!source || catalogue.length !== ids.length
      || !catalogue.every(hasStock)) {
      throw new ShoppingError("Some products are no longer available for this look.");
    }
    list.looks.push({ id, name: "Look with " + source.name, products: ids });
  });
}

export async function removeLook(identity: ShoppingIdentity, id: string) {
  await changeList(identity, async (list) => {
    list.looks = list.looks.filter((look) => look.id !== id);
  });
}
