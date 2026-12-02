import mongoose, { Schema, type Model, type InferSchemaType } from "mongoose";

const walletSchema = new Schema({
  _id: { type: String, required: true },
  balance: { type: Number, required: true, default: 0 },
  referralCode: { type: String, unique: true, sparse: true },
  referredBy: { type: String },
  referralAwardOrder: { type: String },
  hasOrdered: { type: Boolean, required: true, default: false },
}, { timestamps: true });

const entrySchema = new Schema({
  accountId: { type: String, required: true },
  orderId: { type: String, required: true },
  points: { type: Number, required: true },
  reason: { type: String, required: true },
  createdAt: { type: Date, required: true },
});
entrySchema.index({ accountId: 1, createdAt: -1 });

type WalletData = InferSchemaType<typeof walletSchema>;
type EntryData = InferSchemaType<typeof entrySchema>;
export const Wallet = (mongoose.models.RewardWallet as Model<WalletData> | undefined) ?? mongoose.model<WalletData>("RewardWallet", walletSchema);
export const Ledger = (mongoose.models.RewardEntry as Model<EntryData> | undefined) ?? mongoose.model<EntryData>("RewardEntry", entrySchema);
