import type { Types } from "mongoose";
import { hasStock } from "../../catalogue";
import { Product, ProductImage } from "../catalogue/models";
import { findPublicProductsByIds } from "../catalogue/queries";
import { connectDatabase } from "../database";
import { imageDistance, imageFeatures, visualVersion } from "./visual-features";

export class VisualSearchError extends Error {}

export async function searchImage(file: File) {
  if (!file.size || file.size > 1_500_000) throw new VisualSearchError("Choose an image up to 1.5 MB.");

  let query: number[];
  try {
    query = await imageFeatures(Buffer.from(await file.arrayBuffer()));
  } catch {
    throw new VisualSearchError("Choose a valid JPEG, PNG or WebP image.");
  }

  await connectDatabase();
  const cursor = Product.find({
    status: "active", "imageIds.0": { $exists: true },
    variants: { $elemMatch: { archived: false, stock: { $gt: 0 } } },
  }).select("_id imageIds").lean().cursor();

  const ranks: { id: string; distance: number }[] = [];
  let batch: { _id: Types.ObjectId; imageIds: Types.ObjectId[] }[] = [];

  async function scoreBatch() {
    const records = await ProductImage.find({ _id: { $in: batch.flatMap(({ imageIds }) => imageIds) } })
      .select("_id visualVersion visualFeatures").lean();
    const vectors = new Map<string, number[]>();

    for (const record of records) {
      if (record.visualVersion === visualVersion && record.visualFeatures?.length) {
        vectors.set(String(record._id), record.visualFeatures);
        continue;
      }

      const existing = await ProductImage.findById(record._id).select("data");
      if (!existing) continue;
      let features: number[];
      try { features = await imageFeatures(existing.data); }
      catch { continue; }
      await ProductImage.updateOne({ _id: record._id }, { $set: { visualVersion, visualFeatures: features } });
      vectors.set(String(record._id), features);
    }

    for (const product of batch) {
      const distance = Math.min(...product.imageIds.map((id) => {
        const features = vectors.get(String(id));
        return features ? imageDistance(query, features) : Infinity;
      }));
      if (distance <= 0.48) ranks.push({ id: String(product._id), distance });
    }
    ranks.sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
    ranks.length = Math.min(ranks.length, 12);
  }

  for await (const product of cursor) {
    batch.push(product);
    if (batch.length === 30) {
      await scoreBatch();
      batch = [];
    }
  }
  if (batch.length > 0) await scoreBatch();
  const results = await findPublicProductsByIds(ranks.map(({ id }) => id));
  const byId = new Map(results.filter(hasStock).map((product) => [product.id, product]));
  return ranks.flatMap(({ id }) => {
    const product = byId.get(id);
    return product ? [product] : [];
  });
}
