import type { ClientSession } from "mongoose";
import type { BundleRule, CouponRule } from "../../promotions";
import { Category } from "../catalogue/models";
import { connectDatabase } from "../database";
import { Bundle, Coupon, liveOffer } from "./models";

export async function liveBundles(session?: ClientSession) {
  await connectDatabase();
  const rows = await Bundle.find(liveOffer()).sort({ _id: 1 }).session(session ?? null).lean();
  const parents = rows.flatMap(({ categoryId }) => categoryId ? [categoryId] : []);
  const children = parents.length
    ? await Category.find({ parentId: { $in: parents } }).select("parentId").session(session ?? null).lean()
    : [];
  return rows.map((row) => {
    const rules: BundleRule = {
      id: String(row._id), name: row.name, recipe: row.recipe.map(({ productId, quantity }) => ({ productId: String(productId), quantity })),
      eligibleProducts: row.productIds.map(String),
      eligibleCategories: row.categoryId ? [String(row.categoryId), ...children.filter(({ parentId }) => String(parentId) === String(row.categoryId)).map(({ _id }) => String(_id))] : [],
      quantity: row.quantity, kind: row.kind, value: row.value, maxPerOrder: row.maxPerOrder,
    };
    return { ...rules, description: row.description };
  });
}

export async function liveCoupon(code: string, session?: ClientSession): Promise<CouponRule | undefined> {
  if (!code) return undefined;
  await connectDatabase();
  const row = await Coupon.findOne({ code, ...liveOffer() }).session(session ?? null).lean();
  if (!row || (row.limit != null && row.used >= row.limit)) return undefined;
  return { id: String(row._id), code: row.code, kind: row.kind, value: row.value, minimum: row.minimum };
}

export async function consumeCoupon(id: string, session: ClientSession) {
  const result = await Coupon.updateOne({ _id: id, ...liveOffer(), $expr: {
    $or: [{ $eq: ["$limit", null] }, { $lt: ["$used", "$limit"] }],
  } }, { $inc: { used: 1 } }, { session });
  return result.modifiedCount === 1;
}

export async function releaseCoupon(id: string, session: ClientSession) {
  await Coupon.updateOne({ _id: id, used: { $gt: 0 } }, { $inc: { used: -1 } }, { session });
}
