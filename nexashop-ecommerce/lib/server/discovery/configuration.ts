import mongoose, { Types } from "mongoose";
import { z } from "zod";
import { campaignKinds, dayEnd, dayStart, matchAttributes } from "../../discovery";
import { Category, Product, ProductImage } from "../catalogue/models";
import { normalizeProductImages, CatalogueError } from "../catalogue/mutations";
import { idSchema, makeSlug } from "../catalogue/validation";
import { connectDatabase } from "../database";
import { Campaign, OutfitRule } from "./models";

export class DiscoveryError extends Error {}

const optionalId = z.union([idSchema, z.literal("")]);
const rank = z.string().regex(/^\d{1,4}$/, "Enter a display order from 0 to 9999.").transform(Number);
const dates = z.union([z.iso.date(), z.literal("")]);
const codes = z.string().max(3000).transform((value) => [...new Set(value.split(/[,\s]+/).map((code) => code.trim().toUpperCase()).filter(Boolean))]);

export const campaignInput = z.object({
  id: optionalId,
  version: z.string().regex(/^\d{1,10}$/).transform(Number),
  name: z.string().trim().min(2, "Enter the collection name.").max(100),
  slug: z.string().trim().max(120),
  kind: z.enum(campaignKinds),
  description: z.string().trim().min(2, "Enter a short description.").max(500),
  products: codes.refine((items) => items.length > 0 && items.length <= 60, "Enter between 1 and 60 product codes."),
  from: dates,
  to: dates,
  rank,
  active: z.boolean(),
  removeBanner: z.boolean(),
}).refine(({ from, to }) => !from || !to || from <= to, "The end date must be on or after the start date.");

export const outfitInput = z.object({
  id: optionalId,
  name: z.string().trim().min(2, "Enter a rule name.").max(100),
  kind: z.enum(["category", "curated"]),
  sourceCategory: optionalId,
  targetCategory: optionalId,
  sourceCode: z.string().trim().toUpperCase().max(40),
  products: codes,
  match: z.enum(matchAttributes),
  rank,
  active: z.boolean(),
});

async function productIdsForCodes(codes: string[]) {
  const rows = await Product.find({ code: { $in: codes } }).select("_id code").lean();
  const byCode = new Map(rows.map((row) => [row.code, row._id]));
  const missing = codes.find((code) => !byCode.has(code));
  if (missing) throw new DiscoveryError("Product code not found: " + missing);
  return codes.map((code) => byCode.get(code)!);
}

export async function codesForProducts(ids: Types.ObjectId[]) {
  if (ids.length === 0) return new Map<string, string>();
  const rows = await Product.find({ _id: { $in: ids } }).select("_id code").lean();
  return new Map(rows.map((row) => [String(row._id), row.code]));
}

export async function saveCampaign(input: z.output<typeof campaignInput>, banner?: File) {
  const connection = await connectDatabase();
  await Promise.all([Campaign.init(), ProductImage.init()]);
  const slug = makeSlug(input.slug || input.name);
  if (!slug || slug.length > 120) throw new DiscoveryError("Enter a valid collection slug.");
  const productIds = await productIdsForCodes(input.products);
  const [image] = banner ? await normalizeProductImages([banner]) : [];
  await connection.transaction(async (session) => {
    const campaign = input.id ? await Campaign.findById(input.id).session(session) : new Campaign();
    if (!campaign) throw new DiscoveryError("Collection not found.");
    if (input.id && campaign.__v !== input.version) throw new DiscoveryError("This collection changed. Reload and edit it again.");

    const oldBanner = campaign.bannerId;
    const [newBanner] = image ? await ProductImage.create([{ data: image }], { session }) : [];
    campaign.set({
      name: input.name,
      slug,
      kind: input.kind,
      description: input.description,
      productIds,
      startsAt: input.from ? dayStart(input.from) : null,
      endsAt: input.to ? dayEnd(input.to) : null,
      rank: input.rank,
      active: input.active,
      bannerId: newBanner?._id ?? (input.removeBanner ? null : oldBanner),
    });
    await campaign.save({ session });
    if (oldBanner && (newBanner || input.removeBanner)) {
      await ProductImage.deleteOne({ _id: oldBanner }).session(session);
    }
  });
}

export async function saveOutfit(input: z.output<typeof outfitInput>) {
  await connectDatabase();
  let sourceCategory: string | null = null;
  let targetCategory: string | null = null;
  let sourceProduct: Types.ObjectId | null = null;
  let targetProducts: Types.ObjectId[] = [];

  if (input.kind === "category") {
    if (!input.sourceCategory || !input.targetCategory) throw new DiscoveryError("Choose a source and target category.");
    const ids = [...new Set([input.sourceCategory, input.targetCategory])];
    if (await Category.countDocuments({ _id: { $in: ids } }) !== ids.length) {
      throw new DiscoveryError("One of those categories is unavailable.");
    }
    sourceCategory = input.sourceCategory;
    targetCategory = input.targetCategory;
  } else {
    if (!input.sourceCode || input.products.length === 0 || input.products.length > 3) {
      throw new DiscoveryError("Choose a source product and 1 to 3 matching product codes.");
    }
    if (input.products.includes(input.sourceCode)) throw new DiscoveryError("The source product cannot match itself.");
    [sourceProduct, ...targetProducts] = await productIdsForCodes([input.sourceCode, ...input.products]);
  }

  const fields = {
    name: input.name, kind: input.kind, sourceCategory, targetCategory, sourceProduct, targetProducts,
    match: input.kind === "curated" ? "any" as const : input.match, rank: input.rank, active: input.active,
  };
  if (!input.id) {
    await OutfitRule.create(fields);
  } else if (!await OutfitRule.findByIdAndUpdate(input.id, fields)) {
    throw new DiscoveryError("Outfit rule not found.");
  }
}

export function discoveryErrorMessage(error: unknown) {
  if (error instanceof DiscoveryError || error instanceof CatalogueError) return error.message;
  if (error instanceof mongoose.Error.VersionError) return "This record changed. Reload and try again.";
  if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) return "That collection slug is already in use.";
  console.error("Discovery update failed.", error instanceof Error ? error.name : "Unknown error");
  return "Could not save your changes. Try again.";
}
