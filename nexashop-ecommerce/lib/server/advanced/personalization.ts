import { Types } from "mongoose";
import { Product, Category } from "../catalogue/models";
import { listCategories, serializeProduct } from "../catalogue/queries";
import { connectDatabase } from "../database";
import { Order } from "../orders/model";
import { readList } from "../shopping/store";

type Preference = { _id: string; enabled: boolean; includeHistory: boolean; categoryIds: string[] };

async function preferences() {
  const connection = await connectDatabase();
  return connection.getClient().db(connection.name).collection<Preference>("recommendationpreferences");
}

export async function getPreferences(accountId: string): Promise<Omit<Preference, "_id">> {
  const store = await preferences();
  return await store.findOne({ _id: accountId }) ?? { enabled: false, includeHistory: false, categoryIds: [] };
}

export async function savePreferences(accountId: string, input: Omit<Preference, "_id">) {
  const store = await preferences();
  if (input.categoryIds.length && await Category.countDocuments({ _id: { $in: input.categoryIds } }) !== input.categoryIds.length) {
    return false;
  }
  if (input.enabled) {
    await store.updateOne({ _id: accountId }, { $set: input }, { upsert: true });
  } else {
    await store.deleteOne({ _id: accountId });
  }
  return true;
}

async function recentProducts() {
  await connectDatabase();
  const products = await Product.find({
    status: "active", variants: { $elemMatch: { archived: false, stock: { $gt: 0 } } },
  }).sort({ createdAt: -1, _id: -1 }).limit(8).lean();
  return products.map(serializeProduct);
}

export async function recommendationView(accountId?: string) {
  const preference = accountId ? await getPreferences(accountId) : null;
  if (!accountId || !preference?.enabled) return { preference, personalized: false, products: await recentProducts() };

  const weights = new Map(preference.categoryIds.map((id) => [id, 8]));
  const excluded = new Set<string>();
  const categories = await listCategories();
  const parents = new Map(categories.map(({ id, parentId }) => [id, parentId]));

  if (preference.includeHistory) {
    const [{ wishlist }, orders] = await Promise.all([
      readList({ owner: "user:" + accountId }),
      Order.find({ accountId, status: "delivered" }).select("items.productId items.quantity items.returnedQuantity")
        .sort({ updatedAt: -1 }).limit(30).lean(),
    ]);
    const retained = orders.flatMap(({ items }) => items
      .filter((item) => item.quantity > (item.returnedQuantity ?? 0)).map((item) => String(item.productId)));
    const saved = new Set(wishlist);
    for (const id of [...retained, ...saved]) excluded.add(id);
    if (excluded.size) {
      const products = await Product.find({ _id: { $in: [...excluded] } }).select("_id categoryId").lean();
      for (const item of products) {
        const id = String(item.categoryId);
        const weight = saved.has(String(item._id)) ? 3 : 2;
        weights.set(id, (weights.get(id) ?? 0) + weight);
      }
    }
  }

  if (!weights.size) return { preference, personalized: false, products: await recentProducts() };
  const scored = categories.flatMap(({ id }) => {
    const parent = parents.get(id);
    const weight = (weights.get(id) ?? 0) + (parent ? weights.get(parent) ?? 0 : 0);
    return weight ? [{ id, weight }] : [];
  });
  if (!scored.length) return { preference, personalized: false, products: await recentProducts() };
  const rows = await Product.aggregate<Parameters<typeof serializeProduct>[0]>([
    { $match: {
      _id: { $nin: [...excluded].map((id) => new Types.ObjectId(id)) },
      status: "active", variants: { $elemMatch: { archived: false, stock: { $gt: 0 } } },
      categoryId: { $in: scored.map(({ id }) => new Types.ObjectId(id)) },
    } },
    { $set: { affinity: { $switch: {
      branches: scored.map(({ id, weight }) => ({ case: { $eq: ["$categoryId", new Types.ObjectId(id)] }, then: weight })),
      default: 0,
    } } } },
    { $sort: { affinity: -1, createdAt: -1, _id: -1 } },
    { $limit: 8 },
  ]);
  return { preference, personalized: rows.length > 0, products: rows.length ? rows.map(serializeProduct) : await recentProducts() };
}
