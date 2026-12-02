import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

function model<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
}

const kinds = ["price", "stock"] as const;
const subscription = new Schema({
  accountId: { type: String, required: true },
  productId: { type: Schema.Types.ObjectId, required: true },
  kind: { type: String, enum: kinds, required: true },
  sku: { type: String, default: "" },
  readAt: { type: Date, default: null },
}, { timestamps: true });
subscription.index({ accountId: 1, productId: 1, kind: 1, sku: 1 }, { unique: true });

const event = new Schema({
  productId: { type: Schema.Types.ObjectId, required: true },
  kind: { type: String, enum: kinds, required: true },
  sku: { type: String, default: "" },
  before: { type: Number, required: true },
  after: { type: Number, required: true },
  createdAt: { type: Date, required: true },
});
event.index({ productId: 1, kind: 1, sku: 1, createdAt: -1 });

const review = new Schema({
  accountId: { type: String, required: true },
  productId: { type: Schema.Types.ObjectId, required: true },
  rating: { type: Number, required: true },
  body: { type: String, required: true },
  imageId: { type: Schema.Types.ObjectId, default: null, index: true },
  status: { type: String, enum: ["pending", "approved", "rejected"], required: true },
}, { timestamps: true, optimisticConcurrency: true });
review.index({ productId: 1, accountId: 1 }, { unique: true });
review.index({ productId: 1, status: 1, updatedAt: -1 });
review.index({ status: 1, updatedAt: -1 });

export const WatchSubscription = model<InferSchemaType<typeof subscription>>("WatchSubscription", subscription);
export const CatalogueAlert = model<InferSchemaType<typeof event>>("CatalogueAlert", event);
export const ProductReview = model<InferSchemaType<typeof review>>("ProductReview", review);
