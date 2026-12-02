import { Types, type ClientSession } from "mongoose";
import { Product } from "../catalogue/models";
import { connectDatabase } from "../database";
import { CatalogueAlert, WatchSubscription } from "./models";

export type AlertKind = "price" | "stock";

export type CatalogueChange = { kind: AlertKind; sku: string; before: number; after: number };

export async function recordChanges(productId: Types.ObjectId, changes: CatalogueChange[], session: ClientSession) {
  if (!changes.length) return;
  const createdAt = new Date();
  await CatalogueAlert.insertMany(changes.map((change) => ({ ...change, productId, createdAt })), { session });
}

export async function subscribe(accountId: string, productId: string, kind: AlertKind, sku: string) {
  const time = new Date();
  await connectDatabase();
  const product = await Product.findOne({ _id: productId, status: "active" }).select("variants").lean();
  if (!product || (kind === "stock" && !product.variants.some((variant) => variant.sku === sku && !variant.archived && variant.stock === 0))) {
    return false;
  }
  await WatchSubscription.init();
  const key = { accountId, productId, kind, sku };
  try {
    await WatchSubscription.updateOne(key, { $setOnInsert: { ...key, createdAt: time, updatedAt: time } }, { upsert: true, timestamps: false });
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== 11000) throw error;
  }
  return true;
}

export async function alertView(accountId: string) {
  await connectDatabase();
  const subscriptions = await WatchSubscription.find({ accountId }).sort({ createdAt: -1 }).lean();
  if (!subscriptions.length) return { subscriptions, events: [], products: new Map<string, { name: string; slug: string }>() };

  const [history, rows] = await Promise.all([
    CatalogueAlert.find({ $or: subscriptions.map((item) => ({
      productId: item.productId, kind: item.kind, sku: item.sku ?? "", createdAt: { $gte: item.createdAt },
    })) }).sort({ createdAt: -1, _id: -1 }).limit(50).lean(),
    Product.find({ status: "active", _id: { $in: subscriptions.map(({ productId }) => productId) } }).select("name slug").lean(),
  ]);
  const key = (item: { productId: Types.ObjectId; kind: AlertKind; sku?: string | null }) => String(item.productId) + ":" + item.kind + ":" + (item.sku ?? "");
  const byKey = new Map(subscriptions.map((item) => [key(item), item]));
  return {
    subscriptions,
    events: history.map((item) => {
      const readAt = byKey.get(key(item))?.readAt;
      return { ...item, unread: !readAt || item.createdAt > readAt };
    }),
    products: new Map(rows.map((item) => [String(item._id), { name: item.name, slug: item.slug }])),
  };
}

export async function unsubscribe(accountId: string, id: string) {
  await connectDatabase();
  await WatchSubscription.deleteOne({ _id: id, accountId });
}

export async function markAlertsRead(accountId: string) {
  await connectDatabase();
  await WatchSubscription.updateMany({ accountId }, { $set: { readAt: new Date() } });
}
