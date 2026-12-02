import mongoose, { type ClientSession } from "mongoose";
import sharp from "sharp";
import type { z } from "zod";
import { imageFeatures, visualVersion } from "../advanced/visual-features";
import { recordChanges, type CatalogueChange } from "../retention/alerts";
import { CatalogueAlert } from "../retention/models";
import { connectDatabase } from "../database";
import { Category, InventoryMovement, Product, ProductImage } from "./models";
import { categoryInput, productInput, stockInput } from "./validation";

export class CatalogueError extends Error {}

type ProductInput = z.output<typeof productInput>;

export async function saveCategory(input: z.output<typeof categoryInput>) {
  await connectDatabase();
  await Category.init();

  if (input.id) {
    const updated = await Category.findByIdAndUpdate(input.id, { name: input.name, slug: input.slug });
    if (!updated) throw new CatalogueError("Category not found.");
    return;
  }

  if (input.parentId && !await Category.exists({ _id: input.parentId, parentId: null })) {
    throw new CatalogueError("Choose a top-level parent category.");
  }

  await Category.create({ name: input.name, slug: input.slug, parentId: input.parentId || null });
}

export async function normalizeProductImages(files: File[]) {
  if (files.length > 4 || files.some((file) => file.size > 1_500_000)) {
    throw new CatalogueError("Upload up to four images, with each file under 1.5 MB.");
  }

  const output: Buffer[] = [];
  for (const file of files) {
    try {
      const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 25_000_000 });
      const metadata = await image.metadata();
      if (!["jpeg", "png", "webp"].includes(metadata.format ?? "")) throw new Error("Unsupported format");
      output.push(await image.rotate().resize(1440, 1440, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 }).toBuffer());
    } catch {
      throw new CatalogueError("Choose a valid JPEG, PNG or WebP image.");
    }
  }
  return output;
}

export async function saveProduct(input: ProductInput, images: Buffer[]) {
  const connection = await connectDatabase();
  await Promise.all([Product.init(), ProductImage.init(), Category.init(), CatalogueAlert.init()]);
  const indexedImages = await Promise.all(images.map(async (data) => ({
    data, visualVersion, visualFeatures: await imageFeatures(data),
  })));

  return connection.transaction(async (session) => {
    if (!await Category.exists({ _id: input.categoryId }).session(session)) {
      throw new CatalogueError("Choose an existing category.");
    }

    const product = input.id ? await Product.findById(input.id).session(session) : new Product();
    if (!product) throw new CatalogueError("Product not found.");
    if (input.id && product.__v !== input.version) {
      throw new CatalogueError("This product changed. Reload the page before editing it again.");
    }

    const currentVariants = new Map(product.variants.map((variant) => [variant.sku, variant.stock]));
    const previousPrice = product.status === "active" ? product.salePrice ?? product.price : null;
    const previousAvailable = new Set(product.status === "active"
      ? product.variants.filter(({ stock, archived }) => stock > 0 && !archived).map(({ sku }) => sku) : []);
    if ([...currentVariants.keys()].some((sku) => !input.variants.some((variant) => variant.sku === sku))) {
      throw new CatalogueError("Existing SKUs stay with the product. Archive a variant to stop offering it.");
    }

    const currentImages = product.imageIds.map(String);
    const keep = new Set(input.keepImages);
    if ([...keep].some((id) => !currentImages.includes(id)) || keep.size + images.length > 4) {
      throw new CatalogueError("Keep or upload up to four photos for this product.");
    }

    const keptImages = product.imageIds.filter((id) => keep.has(String(id)));
    const removedImages = product.imageIds.filter((id) => !keep.has(String(id)));
    const newImages = indexedImages.length
      ? await ProductImage.insertMany(indexedImages, { session })
      : [];

    product.set({
      name: input.name,
      slug: input.slug,
      code: input.code,
      categoryId: input.categoryId,
      audience: input.collection,
      status: input.status,
      description: input.description,
      price: input.price,
      salePrice: input.salePrice,
      attributes: input.attributes,
      imageIds: [...keptImages, ...newImages.map((image) => image._id)],
      variants: input.variants.map((variant) => ({ ...variant, stock: currentVariants.get(variant.sku) ?? 0 })),
    });
    await product.save({ session });
    if (input.id && product.status === "active") {
      const changes: CatalogueChange[] = [];
      const price = product.salePrice ?? product.price;
      if (previousPrice !== null && price < previousPrice) changes.push({ kind: "price", sku: "", before: previousPrice, after: price });
      for (const variant of product.variants) {
        if (!variant.archived && variant.stock > 0 && !previousAvailable.has(variant.sku)) {
          changes.push({ kind: "stock", sku: variant.sku, before: 0, after: variant.stock });
        }
      }
      await recordChanges(product._id, changes, session);
    }

    if (removedImages.length > 0) {
      await ProductImage.deleteMany({ _id: { $in: removedImages } }).session(session);
    }
    return String(product._id);
  });
}

export async function adjustStock(input: z.output<typeof stockInput>, actorId: string) {
  const connection = await connectDatabase();
  await Promise.all([Product.init(), InventoryMovement.init(), CatalogueAlert.init()]);
  await connection.transaction((session) => adjustStockInSession(input, actorId, session));
}

export async function adjustStockInSession(
  input: z.output<typeof stockInput>,
  actorId: string,
  session: ClientSession,
  requireActive = false,
) {
  const product = await Product.findOneAndUpdate({
    _id: input.productId,
    ...(requireActive ? { status: "active" as const } : {}),
    variants: { $elemMatch: {
      sku: input.sku,
      ...(requireActive ? { archived: false } : {}),
      stock: { $gte: Math.max(0, -input.delta), $lte: 1_000_000 - Math.max(0, input.delta) },
    } },
  }, {
    $inc: { "variants.$.stock": input.delta, __v: 1 },
  }, { returnDocument: "after", session });

  const variant = product?.variants.find((item) => item.sku === input.sku);
  if (!product || !variant) throw new CatalogueError("Variant not found, or the change would put stock outside the allowed range.");
  if (product.status === "active" && !variant.archived && variant.stock > 0 && variant.stock - input.delta <= 0) {
    await recordChanges(product._id, [{ kind: "stock", sku: input.sku, before: 0, after: variant.stock }], session);
  }

  await InventoryMovement.create([{
    productId: new mongoose.Types.ObjectId(input.productId),
    sku: input.sku,
    delta: input.delta,
    stockAfter: variant.stock,
    reason: input.reason,
    actorId,
  }], { session });
}

export function catalogueErrorMessage(error: unknown) {
  if (error instanceof CatalogueError) return error.message;
  if (error instanceof mongoose.Error.VersionError) return "This product changed. Reload the page and try again.";
  if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
    return "That slug, product code or variant SKU is already in use.";
  }
  console.error("Catalogue write failed.", error instanceof Error ? error.name : "Unknown error");
  return "Could not save your changes. Try again.";
}
