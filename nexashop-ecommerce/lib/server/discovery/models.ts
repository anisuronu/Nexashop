import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { campaignKinds, matchAttributes } from "../../discovery";

const campaignSchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  kind: { type: String, required: true, enum: campaignKinds },
  productIds: [{ type: Schema.Types.ObjectId, required: true }],
  bannerId: { type: Schema.Types.ObjectId, default: null, index: true },
  startsAt: { type: Date, default: null },
  endsAt: { type: Date, default: null },
  rank: { type: Number, required: true },
  active: { type: Boolean, required: true },
  __v: { type: Number, default: 0 },
}, { timestamps: true, optimisticConcurrency: true });
campaignSchema.index({ active: 1, rank: 1 });

const ruleSchema = new Schema({
  name: { type: String, required: true },
  kind: { type: String, required: true, enum: ["category", "curated"] },
  sourceCategory: { type: Schema.Types.ObjectId, default: null },
  targetCategory: { type: Schema.Types.ObjectId, default: null },
  sourceProduct: { type: Schema.Types.ObjectId, default: null },
  targetProducts: [{ type: Schema.Types.ObjectId, required: true }],
  match: { type: String, required: true, enum: matchAttributes },
  rank: { type: Number, required: true },
  active: { type: Boolean, required: true },
}, { timestamps: true });
ruleSchema.index({ active: 1, sourceCategory: 1, rank: 1 });
ruleSchema.index({ active: 1, sourceProduct: 1, rank: 1 });

type CampaignData = InferSchemaType<typeof campaignSchema>;
type RuleData = InferSchemaType<typeof ruleSchema>;

export const Campaign = (mongoose.models.Campaign as Model<CampaignData> | undefined)
  ?? mongoose.model<CampaignData>("Campaign", campaignSchema);
export const OutfitRule = (mongoose.models.OutfitRule as Model<RuleData> | undefined)
  ?? mongoose.model<RuleData>("OutfitRule", ruleSchema);

export function liveCampaign(now = new Date()) {
  return {
    active: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
    ],
  };
}
