import { Types, type ClientSession, type PipelineStage } from "mongoose";
import { cache } from "react";
import type { CatalogueProduct } from "../../catalogue";
import type { CatalogueFilters } from "../../storefront-filters";
import { connectDatabase } from "../database";
import { Category, InventoryMovement, Product, type ProductDocument } from "./models";
import { idSchema } from "./validation";

export const cataloguePageSize = 24;

export function pageNumber(value: string | string[] | undefined) {
  return typeof value === "string" && /^\d{1,4}$/.test(value) ? Math.max(1, Number(value)) : 1;
}

export function serializeProduct(product: ProductDocument & { _id: Types.ObjectId }): CatalogueProduct {
  return {
    id: String(product._id),
    version: product.__v,
    name: product.name,
    slug: product.slug,
    code: product.code,
    categoryId: String(product.categoryId),
    collection: product.audience,
    status: product.status,
    description: product.description,
    price: product.price,
    salePrice: product.salePrice ?? null,
    imageIds: product.imageIds.map(String),
    variants: product.variants.map(({ sku, size, color, stock, archived, chestCm, waistCm }) => ({ sku, size, color, stock, archived, chestCm, waistCm })),
    attributes: Object.fromEntries(
      product.attributes instanceof Map ? product.attributes : Object.entries(product.attributes ?? {}),
    ),
  };
}

export async function listCategories() {
  await connectDatabase();
  const categories = await Category.find().sort({ name: 1 }).lean();
  return categories.map((category) => ({
    id: String(category._id),
    name: category.name,
    slug: category.slug,
    parentId: category.parentId ? String(category.parentId) : null,
  }));
}

export async function findAdminProduct(id: string) {
  if (!idSchema.safeParse(id).success) return null;
  await connectDatabase();
  const product = await Product.findById(id).lean();
  return product ? serializeProduct(product) : null;
}

export const findPublicProduct = cache(async function findPublicProduct(slug: string) {
  await connectDatabase();
  const product = await Product.findOne({ slug, status: "active" }).lean();
  return product ? serializeProduct(product) : null;
});

export async function listProducts(page: number) {
  await connectDatabase();
  const rows = await Product.find().sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * cataloguePageSize).limit(cataloguePageSize + 1).lean();
  return { products: rows.slice(0, cataloguePageSize).map(serializeProduct), hasNext: rows.length > cataloguePageSize };
}

export async function findPublicProductsByIds(ids: string[], session?: ClientSession) {
  if (ids.length === 0) return [];
  await connectDatabase();
  const products = await Product.find({ _id: { $in: ids }, status: "active" }).session(session ?? null).lean();
  return products.map(serializeProduct);
}

function escapeSearch(value: string) {
  return value.replace(/[.*+?^{}()|[\]\\$]/g, "\\$&");
}

export async function browseProducts(
  page: number,
  filters: Partial<CatalogueFilters> = {},
  categoryIds?: string[],
  pageSize = cataloguePageSize,
) {
  await connectDatabase();
  const filter: Record<string, unknown> = { status: "active" };
  if (categoryIds) filter.categoryId = { $in: categoryIds.map((id) => new Types.ObjectId(id)) };
  if (filters.collection) filter.audience = filters.collection;
  if (filters.q) {
    const search = new RegExp(escapeSearch(filters.q), "i");
    filter.$or = ["name", "code", "description", "attributes.brand", "attributes.tags"].map((field) => ({ [field]: search }));
  }
  if (filters.size || filters.color || filters.stock) {
    filter.variants = { $elemMatch: {
      archived: false,
      ...(filters.size ? { size: new RegExp("^" + escapeSearch(filters.size) + "$", "i") } : {}),
      ...(filters.color ? { color: new RegExp("^" + escapeSearch(filters.color) + "$", "i") } : {}),
      ...(filters.stock ? { stock: { $gt: 0 } } : {}),
    } };
  }

  const pipeline: PipelineStage[] = [{ $match: filter }];
  if (filters.sort && filters.sort !== "newest") {
    pipeline.push(
      { $set: { effectivePrice: { $ifNull: ["$salePrice", "$price"] } } },
      { $sort: { effectivePrice: filters.sort === "price-low" ? 1 : -1, _id: -1 } },
    );
  } else {
    pipeline.push({ $sort: { createdAt: -1, _id: -1 } });
  }
  pipeline.push({ $skip: (page - 1) * pageSize }, { $limit: pageSize + 1 });
  const rows = await Product.aggregate<ProductDocument & { _id: Types.ObjectId }>(pipeline);
  return { products: rows.slice(0, pageSize).map(serializeProduct), hasNext: rows.length > pageSize };
}

export async function catalogueOptions() {
  await connectDatabase();
  const [options] = await Product.aggregate<{
    sizes: { _id: string }[];
    colors: { _id: string }[];
  }>([
    { $match: { status: "active" } },
    { $unwind: "$variants" },
    { $match: { "variants.archived": false } },
    { $facet: {
      sizes: [{ $group: { _id: "$variants.size" } }, { $sort: { _id: 1 } }, { $limit: 100 }],
      colors: [{ $group: { _id: "$variants.color" } }, { $sort: { _id: 1 } }, { $limit: 100 }],
    } },
  ]);
  return {
    sizes: options?.sizes.map(({ _id }) => _id) ?? [],
    colors: options?.colors.map(({ _id }) => _id) ?? [],
  };
}

export async function getInventoryHistory(productId?: string) {
  await connectDatabase();
  return InventoryMovement.find(productId ? { productId } : {}).sort({ createdAt: -1, _id: -1 }).limit(50).lean();
}
