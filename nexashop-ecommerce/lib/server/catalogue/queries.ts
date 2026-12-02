import type { Types } from "mongoose";
import { cache } from "react";
import type { CatalogueProduct } from "../../catalogue";
import { connectDatabase } from "../database";
import { Category, InventoryMovement, Product, type ProductDocument } from "./models";
import { idSchema } from "./validation";

export const cataloguePageSize = 24;

export function pageNumber(value: string | string[] | undefined) {
  return typeof value === "string" && /^\d{1,4}$/.test(value) ? Math.max(1, Number(value)) : 1;
}

function serializeProduct(product: ProductDocument & { _id: Types.ObjectId }): CatalogueProduct {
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
    variants: product.variants.map(({ sku, size, color, stock, archived }) => ({ sku, size, color, stock, archived })),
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

export async function listProducts(page: number, categoryIds?: string[]) {
  await connectDatabase();
  const filter = categoryIds ? { status: "active" as const, categoryId: { $in: categoryIds } } : {};
  const rows = await Product.find(filter).sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * cataloguePageSize).limit(cataloguePageSize + 1).lean();
  return { products: rows.slice(0, cataloguePageSize).map(serializeProduct), hasNext: rows.length > cataloguePageSize };
}

export async function getInventoryHistory(productId?: string) {
  await connectDatabase();
  return InventoryMovement.find(productId ? { productId } : {}).sort({ createdAt: -1, _id: -1 }).limit(50).lean();
}
