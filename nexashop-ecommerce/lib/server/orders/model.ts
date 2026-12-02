import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { fulfilmentStatuses, paymentStatuses, returnStatuses, shippingZones } from "../../orders";

const itemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, required: true },
  name: { type: String, required: true },
  sku: { type: String, required: true },
  size: { type: String, required: true },
  color: { type: String, required: true },
  unitPrice: { type: Number, required: true },
  netPrice: { type: Number },
  pointsValue: { type: Number },
  quantity: { type: Number, required: true },
  returnedQuantity: { type: Number, required: true, default: 0 },
}, { _id: false });

const deliverySchema = new Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String, required: true },
  district: { type: String, required: true },
  zone: { type: String, required: true, enum: shippingZones },
}, { _id: false });

const eventSchema = new Schema({
  at: { type: Date, required: true },
  label: { type: String, required: true },
  detail: { type: String },
  actorId: { type: String, required: true },
}, { _id: false });

const returnSchema = new Schema({
  requestId: { type: String, required: true },
  sku: { type: String, required: true },
  quantity: { type: Number, required: true },
  reason: { type: String, required: true },
  status: { type: String, required: true, enum: returnStatuses },
  refund: { type: Number, required: true, default: 0 },
  requestedAt: { type: Date, required: true },
  resolvedAt: { type: Date },
}, { _id: false });

const paymentSchema = new Schema({
  method: { type: String, required: true, enum: ["cod"] },
  status: { type: String, required: true, enum: paymentStatuses },
  collectedAmount: { type: Number, required: true, default: 0 },
  refundedAmount: { type: Number, required: true, default: 0 },
}, { _id: false });

const orderSchema = new Schema({
  accountId: { type: String, required: true },
  orderNumber: { type: String, required: true, unique: true },
  requestKey: { type: String, required: true },
  status: { type: String, required: true, enum: fulfilmentStatuses },
  currency: { type: String, required: true, enum: ["BDT"] },
  subtotal: { type: Number, required: true },
  shippingFee: { type: Number, required: true },
  total: { type: Number, required: true },
  rewards: { type: new Schema({
    spent: { type: Number, required: true },
    restored: { type: Number, required: true },
    earned: { type: Number, required: true },
    referralReversed: { type: Boolean, required: true },
  }, { _id: false }), default: undefined },
  promotion: { type: new Schema({
    kind: { type: String, required: true, enum: ["coupon", "bundle"] },
    id: { type: String, required: true },
    name: { type: String, required: true },
    amount: { type: Number, required: true },
  }, { _id: false }), default: undefined },
  delivery: { type: deliverySchema, required: true },
  payment: { type: paymentSchema, required: true },
  items: { type: [itemSchema], required: true },
  events: { type: [eventSchema], required: true },
  returns: { type: [returnSchema], required: true, default: [] },
}, { timestamps: true, optimisticConcurrency: true });

orderSchema.index({ accountId: 1, requestKey: 1 }, { unique: true });
orderSchema.index({ accountId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ "returns.status": 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });

export type StoredOrder = InferSchemaType<typeof orderSchema>;
export const Order = (mongoose.models.Order as Model<StoredOrder> | undefined) ?? mongoose.model<StoredOrder>("Order", orderSchema);
