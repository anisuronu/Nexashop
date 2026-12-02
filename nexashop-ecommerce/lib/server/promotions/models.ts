import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const common = {
  active: { type: Boolean, required: true },
  startsAt: { type: Date, default: null },
  endsAt: { type: Date, default: null },
};

const couponSchema = new Schema({
  ...common,
  code: { type: String, required: true, unique: true },
  kind: { type: String, enum: ["fixed", "percent"], required: true },
  value: { type: Number, required: true },
  minimum: { type: Number, required: true },
  limit: { type: Number, default: null },
  used: { type: Number, required: true, default: 0 },
}, { timestamps: true });

const recipeItem = new Schema({
  productId: { type: Schema.Types.ObjectId, required: true },
  quantity: { type: Number, required: true },
}, { _id: false });

const bundleSchema = new Schema({
  ...common,
  name: { type: String, required: true },
  description: { type: String, required: true },
  recipe: { type: [recipeItem], default: [] },
  productIds: [{ type: Schema.Types.ObjectId, required: true }],
  categoryId: { type: Schema.Types.ObjectId, default: null },
  quantity: { type: Number, required: true },
  kind: { type: String, enum: ["fixed", "percent", "free"], required: true },
  value: { type: Number, required: true },
  maxPerOrder: { type: Number, required: true },
}, { timestamps: true });

type CouponData = InferSchemaType<typeof couponSchema>;
type BundleData = InferSchemaType<typeof bundleSchema>;
export const Coupon = (mongoose.models.Coupon as Model<CouponData> | undefined) ?? mongoose.model<CouponData>("Coupon", couponSchema);
export const Bundle = (mongoose.models.Bundle as Model<BundleData> | undefined) ?? mongoose.model<BundleData>("Bundle", bundleSchema);

export function liveOffer(now = new Date()) {
  return { active: true, $and: [
    { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
    { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
  ] };
}
