import { Types } from "mongoose";
import { cache } from "react";
import { hasStock, type CatalogueProduct } from "../../catalogue";
import { Category, Product, type ProductDocument } from "../catalogue/models";
import { serializeProduct } from "../catalogue/queries";
import { connectDatabase } from "../database";
import { Campaign, OutfitRule, liveCampaign } from "./models";
import { orderedPublicProducts } from "./sales";

export async function publicCampaigns(limit?: number) {
  await connectDatabase();
  const query = Campaign.find(liveCampaign()).sort({ rank: 1, _id: 1 });
  return limit === undefined ? query.lean() : query.limit(limit).lean();
}

export const findLiveCampaign = cache(async (slug: string) => {
  await connectDatabase();
  return Campaign.findOne({ slug, ...liveCampaign() }).lean();
});

export async function publicCampaign(slug: string) {
  const campaign = await findLiveCampaign(slug);
  if (!campaign) return null;
  const products = await orderedPublicProducts(campaign.productIds.map(String));
  return { campaign, products };
}

export async function adminCampaigns() {
  await connectDatabase();
  return Campaign.find().sort({ rank: 1, _id: 1 }).lean();
}

export async function adminOutfits() {
  await connectDatabase();
  return OutfitRule.find().sort({ rank: 1, _id: 1 }).lean();
}

export async function matchingOutfit(source: CatalogueProduct) {
  if (!hasStock(source)) return null;
  await connectDatabase();
  const category = await Category.findById(source.categoryId).select("parentId").lean();
  const sourceCategories = [source.categoryId, ...(category?.parentId ? [String(category.parentId)] : [])];
  const candidates = OutfitRule.find({
    active: true,
    $or: [{ sourceProduct: source.id, kind: "curated" }, { sourceCategory: { $in: sourceCategories }, kind: "category" }],
  }).sort({ rank: 1, _id: 1 }).lean().cursor();

  for await (const rule of candidates) {
    if (rule.kind === "curated") {
      const products = await orderedPublicProducts(rule.targetProducts.map(String));
      if (products.length > 0 && products.length === rule.targetProducts.length && products.every(hasStock)) {
        return { name: rule.name, products };
      }
      continue;
    }
    if (!rule.targetCategory) continue;
    const children = await Category.find({ parentId: rule.targetCategory }).select("_id").lean();
    const filter = matchConditions(rule.match, source);
    if (!filter) continue;
    const rows = await Product.aggregate<ProductDocument & { _id: Types.ObjectId }>([
      { $match: {
        ...filter,
        _id: { $ne: new Types.ObjectId(source.id) },
        categoryId: { $in: [rule.targetCategory, ...children.map(({ _id }) => _id)] },
        status: "active",
      } },
      { $sort: { createdAt: -1, _id: -1 } },
      { $limit: 3 },
    ]);
    if (rows.length > 0) return { name: rule.name, products: rows.map(serializeProduct) };
  }
  return null;
}

function matchConditions(match: string, source: CatalogueProduct): Record<string, unknown> | null {
  const stock = { archived: false, stock: { $gt: 0 } };
  const filter: Record<string, unknown> = { variants: { $elemMatch: stock } };
  if (match === "any") return filter;
  if (match === "collection") {
    if (source.collection !== "Unisex") filter.audience = { $in: [source.collection, "Unisex"] };
  } else if (match === "color") {
    const colors = source.variants.filter(({ archived, stock }) => !archived && stock > 0).map(({ color }) => exact(color));
    filter.variants = { $elemMatch: { ...stock, color: { $in: colors } } };
  } else if (match === "price") {
    const price = source.salePrice ?? source.price;
    const effectivePrice = { $ifNull: ["$salePrice", "$price"] };
    filter.$expr = { $and: [
      { $gte: [effectivePrice, Math.floor(price * 0.7)] }, { $lte: [effectivePrice, Math.ceil(price * 1.3)] },
    ] };
  } else {
    const value = source.attributes[match as keyof CatalogueProduct["attributes"]];
    if (!value) return null;
    filter["attributes." + match] = exact(value);
  }
  return filter;
}

function exact(value: string) {
  return new RegExp("^" + value.replace(/[.*+?^{}()|[\]\\$]/g, "\\$&") + "$", "i");
}
