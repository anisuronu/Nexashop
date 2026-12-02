import { Types, type PipelineStage } from "mongoose";
import { z } from "zod";
import { collections } from "../../catalogue";
import { dayEnd, dayField, dayStart } from "../../discovery";
import { findPublicProductsByIds } from "../catalogue/queries";
import { Product } from "../catalogue/models";
import { connectDatabase } from "../database";
import { Order } from "../orders/model";

type SalesWindow = { from?: Date; to?: Date };
type ProductRank = {
  _id: Types.ObjectId;
  name: string;
  units: number;
  revenue: number;
  stock: number;
  code?: string;
};

const netUnits = { $subtract: ["$items.quantity", { $ifNull: ["$items.returnedQuantity", 0] }] };
const inStock = { $elemMatch: { archived: false, stock: { $gt: 0 } } };

export function salesFilters(query: Record<string, string | string[] | undefined>) {
  const today = new Date();
  const date = z.iso.date();
  const fromQuery = date.safeParse(query.from);
  const toQuery = date.safeParse(query.to);
  const from = fromQuery.success ? fromQuery.data : dayField(new Date(today.getTime() - 29 * 86_400_000));
  const to = toQuery.success ? toQuery.data : dayField(today);
  const category = typeof query.category === "string" ? query.category : "";
  const limit = query.limit === "10" ? 10 : query.limit === "50" ? 50 : 20;
  return { from, to, category, limit, invalid: from > to };
}

export function reportCategoryIds(slug: string, categories: { id: string; slug: string; parentId: string | null }[]) {
  if (!slug) return undefined;
  const selected = categories.find((category) => category.slug === slug);
  return selected ? categories.filter(({ id, parentId }) => id === selected.id || parentId === selected.id).map(({ id }) => id) : [];
}

function delivered(window: SalesWindow): PipelineStage.Match {
  const date = { ...(window.from ? { $gte: window.from } : {}), ...(window.to ? { $lte: window.to } : {}) };
  return {
    $match: {
      status: "delivered",
      ...(window.from || window.to ? { events: { $elemMatch: { label: "Delivered", at: date } } } : {}),
    },
  };
}

function stockExpression() {
  return {
    $cond: [
      { $eq: ["$product.status", "active"] },
      { $sum: { $map: {
        input: { $ifNull: ["$product.variants", []] },
        as: "variant",
        in: { $cond: ["$$variant.archived", 0, "$$variant.stock"] },
      } } },
      0,
    ],
  };
}

function rankedSales(window: SalesWindow): PipelineStage[] {
  return [
    delivered(window),
    { $unwind: "$items" },
    { $set: { netUnits } },
    { $match: { netUnits: { $gt: 0 } } },
    { $group: {
      _id: "$items.productId",
      name: { $first: "$items.name" },
      units: { $sum: "$netUnits" },
      revenue: { $sum: { $let: {
        vars: { net: { $ifNull: ["$items.netPrice", { $multiply: ["$items.quantity", "$items.unitPrice"] }] } },
        in: { $subtract: ["$$net", { $floor: { $divide: [
          { $multiply: ["$$net", { $ifNull: ["$items.returnedQuantity", 0] }] }, "$items.quantity",
        ] } }] },
      } } },
    } },
    { $lookup: { from: Product.collection.name, localField: "_id", foreignField: "_id", as: "product" } },
    { $set: { product: { $arrayElemAt: ["$product", 0] } } },
  ];
}

export async function salesReport(filters: ReturnType<typeof salesFilters>, categoryIds?: string[]) {
  const empty = { rows: [] as ProductRank[], totals: { units: 0, revenue: 0, products: 0 } };
  if (filters.invalid) return empty;
  await connectDatabase();
  const [result] = await Order.aggregate<{
    rows: ProductRank[];
    totals: { units: number; revenue: number; products: number }[];
  }>([
    ...rankedSales({ from: dayStart(filters.from), to: dayEnd(filters.to) }),
    ...(categoryIds ? [{ $match: { "product.categoryId": { $in: categoryIds.map((id) => new Types.ObjectId(id)) } } }] : []),
    { $facet: {
      rows: [
        { $sort: { units: -1, revenue: -1, _id: 1 } },
        { $limit: filters.limit },
        { $project: {
          units: 1, revenue: 1, code: "$product.code", name: { $ifNull: ["$product.name", "$name"] }, stock: stockExpression(),
        } },
      ],
      totals: [{ $group: { _id: null, units: { $sum: "$units" }, revenue: { $sum: "$revenue" }, products: { $sum: 1 } } }],
    } },
  ]);
  return { rows: result?.rows ?? [], totals: result?.totals[0] ?? empty.totals };
}

export async function popularProducts(from?: Date, collection?: (typeof collections)[number]) {
  await connectDatabase();
  const rows = await Order.aggregate<{ _id: Types.ObjectId }>([
    ...rankedSales({ from }),
    { $match: { "product.status": "active", "product.variants": inStock, ...(collection ? { "product.audience": collection } : {}) } },
    { $sort: { units: -1, revenue: -1, _id: 1 } },
    { $limit: 4 },
    { $project: { _id: 1 } },
  ]);
  return orderedPublicProducts(rows.map(({ _id }) => String(_id)));
}

export function trendingProducts(collection?: (typeof collections)[number]) {
  return popularProducts(new Date(Date.now() - 7 * 86_400_000), collection);
}

export async function relatedPurchases(productId: string) {
  await connectDatabase();
  const id = new Types.ObjectId(productId);
  const rows = await Order.aggregate<{ _id: Types.ObjectId; frequency: number }>([
    { $match: { status: "delivered", items: { $elemMatch: { productId: id } } } },
    { $match: { $expr: { $anyElementTrue: [{ $map: {
      input: "$items", as: "item",
      in: { $and: [
        { $eq: ["$$item.productId", id] },
        { $gt: ["$$item.quantity", { $ifNull: ["$$item.returnedQuantity", 0] }] },
      ] },
    } }] } } },
    { $unwind: "$items" },
    { $match: { "items.productId": { $ne: id }, $expr: { $gt: [netUnits, 0] } } },
    { $group: { _id: { order: "$_id", product: "$items.productId" } } },
    { $group: { _id: "$_id.product", frequency: { $sum: 1 } } },
    { $lookup: { from: Product.collection.name, localField: "_id", foreignField: "_id", as: "product" } },
    { $set: { product: { $arrayElemAt: ["$product", 0] } } },
    { $match: { "product.status": "active", "product.variants": inStock } },
    { $sort: { frequency: -1, _id: 1 } },
    { $limit: 4 },
    { $project: { _id: 1, frequency: 1 } },
  ]);
  const products = await orderedPublicProducts(rows.map(({ _id }) => String(_id)));
  const best = new Set(rows.filter(({ frequency }) => frequency >= 2).map(({ _id }) => String(_id)));
  return {
    frequently: products.filter(({ id }) => best.has(id)),
    also: products.filter(({ id }) => !best.has(id)),
  };
}

export async function orderedPublicProducts(ids: string[]) {
  const products = await findPublicProductsByIds(ids);
  const byId = new Map(products.map((item) => [item.id, item]));
  return ids.flatMap((id) => {
    const product = byId.get(id);
    return product ? [product] : [];
  });
}
