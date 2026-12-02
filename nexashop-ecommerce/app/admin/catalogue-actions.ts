"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "../../lib/server/session";
import {
  adjustStock,
  catalogueErrorMessage,
  normalizeProductImages,
  saveCategory,
  saveProduct,
} from "../../lib/server/catalogue/mutations";
import { categoryInput, makeSlug, productInput, stockInput } from "../../lib/server/catalogue/validation";
import { attributeLabels } from "../../lib/catalogue";

export type CatalogueActionState = { error?: string; success?: string };

async function checkAdmin() {
  const user = await requireUser("/admin");
  return user.role === "admin" ? user : null;
}

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

export async function updateCategory(_: CatalogueActionState, form: FormData): Promise<CatalogueActionState> {
  if (!await checkAdmin()) return { error: "Administrator access required." };

  const name = field(form, "name");
  const parsed = categoryInput.safeParse({
    id: field(form, "id"),
    name,
    slug: makeSlug(field(form, "slug") || name),
    parentId: field(form, "parentId"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    await saveCategory(parsed.data);
  } catch (error) {
    return { error: catalogueErrorMessage(error) };
  }
  revalidatePath("/admin/categories");
  revalidatePath("/products");
  return { success: "Category saved." };
}

export async function updateProduct(_: CatalogueActionState, form: FormData): Promise<CatalogueActionState> {
  if (!await checkAdmin()) return { error: "Administrator access required." };

  const name = field(form, "name");
  const variants = form.getAll("variantKey").map((key) => ({
    sku: field(form, "sku-" + key),
    size: field(form, "size-" + key),
    color: field(form, "color-" + key),
    archived: field(form, "archived-" + key) === "on",
    chestCm: field(form, "chestCm-" + key),
    waistCm: field(form, "waistCm-" + key),
  }));
  const parsed = productInput.safeParse({
    id: field(form, "id"),
    version: field(form, "version"),
    name,
    slug: makeSlug(field(form, "slug") || name),
    code: field(form, "code"),
    categoryId: field(form, "categoryId"),
    collection: field(form, "collection"),
    status: field(form, "status"),
    description: field(form, "description"),
    price: field(form, "price"),
    salePrice: field(form, "salePrice"),
    keepImages: form.getAll("keepImage"),
    attributes: Object.fromEntries(Object.keys(attributeLabels).map((key) => [key, field(form, key)])),
    variants,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  let productId;
  try {
    const files = form.getAll("images").filter((file): file is File => file instanceof File && file.size > 0);
    const images = await normalizeProductImages(files);
    productId = await saveProduct(parsed.data, images);
  } catch (error) {
    return { error: catalogueErrorMessage(error) };
  }

  revalidatePath("/admin/products");
  revalidatePath("/admin/products/" + productId);
  revalidatePath("/products", "layout");
  redirect("/admin/products?status=saved");
}

export async function changeStock(_: CatalogueActionState, form: FormData): Promise<CatalogueActionState> {
  const admin = await checkAdmin();
  if (!admin) return { error: "Administrator access required." };

  const parsed = stockInput.safeParse({
    productId: field(form, "productId"),
    sku: field(form, "sku"),
    delta: field(form, "delta"),
    reason: field(form, "reason"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    await adjustStock(parsed.data, admin.id);
  } catch (error) {
    return { error: catalogueErrorMessage(error) };
  }

  revalidatePath("/admin/inventory");
  revalidatePath("/admin/products");
  revalidatePath("/products", "layout");
  return { success: "Stock updated and recorded." };
}
