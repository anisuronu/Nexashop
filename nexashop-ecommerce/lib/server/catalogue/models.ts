import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { collections, productStatuses } from "../../catalogue";

function model<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
}

const categorySchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  parentId: { type: Schema.Types.ObjectId, default: null, index: true },
}, { timestamps: true });

const variantSchema = new Schema({
  sku: { type: String, required: true },
  size: { type: String, required: true },
  color: { type: String, required: true },
  stock: { type: Number, required: true, default: 0 },
  archived: { type: Boolean, required: true, default: false },
  chestCm: { type: Number, default: null },
  waistCm: { type: Number, default: null },
}, { _id: false });

const productSchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  code: { type: String, required: true, unique: true },
  categoryId: { type: Schema.Types.ObjectId, required: true },
  audience: { type: String, enum: collections, required: true },
  description: { type: String, default: "" },
  price: { type: Number, required: true },
  salePrice: { type: Number, default: null },
  status: { type: String, enum: productStatuses, required: true },
  attributes: { type: Map, of: String, default: {} },
  imageIds: [{ type: Schema.Types.ObjectId, required: true }],
  variants: { type: [variantSchema], required: true },
  __v: { type: Number, default: 0 },
}, { timestamps: true, optimisticConcurrency: true });
productSchema.index({ "variants.sku": 1 }, { unique: true });
productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, categoryId: 1, createdAt: -1 });

const imageSchema = new Schema({
  data: { type: Buffer, required: true },
  visualVersion: { type: Number },
  visualFeatures: { type: [Number], default: undefined },
});

const movementSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, required: true },
  sku: { type: String, required: true },
  delta: { type: Number, required: true },
  stockAfter: { type: Number, required: true },
  reason: { type: String, required: true },
  actorId: { type: String, required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
movementSchema.index({ createdAt: -1 });

export type ProductDocument = InferSchemaType<typeof productSchema>;

export const Category = model<InferSchemaType<typeof categorySchema>>("Category", categorySchema);
export const Product = model<ProductDocument>("Product", productSchema);
export const ProductImage = model<InferSchemaType<typeof imageSchema>>("ProductImage", imageSchema);
export const InventoryMovement = model<InferSchemaType<typeof movementSchema>>("InventoryMovement", movementSchema);
