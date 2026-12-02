import { Types, type ClientSession } from "mongoose";
import { Product, ProductImage } from "../catalogue/models";
import { normalizeProductImages } from "../catalogue/mutations";
import { connectDatabase } from "../database";
import { Order } from "../orders/model";
import { ProductReview } from "./models";

export class ReviewError extends Error {}

export async function hasVerifiedPurchase(accountId: string, productId: string, session?: ClientSession) {
  const id = new Types.ObjectId(productId);
  return Boolean(await Order.exists({
    accountId, status: "delivered", "items.productId": id,
    $expr: { $anyElementTrue: [{ $map: {
      input: "$items", as: "item",
      in: { $and: [
        { $eq: ["$$item.productId", id] },
        { $gt: ["$$item.quantity", { $ifNull: ["$$item.returnedQuantity", 0] }] },
      ] },
    } }] },
  }).session(session ?? null));
}

export async function reviewView(productId: string, accountId?: string) {
  await connectDatabase();
  const [published, own, eligible] = await Promise.all([
    ProductReview.find({ productId, status: "approved" }).select("rating body imageId updatedAt").sort({ updatedAt: -1 }).limit(8).lean(),
    accountId ? ProductReview.findOne({ productId, accountId }).lean() : null,
    accountId ? hasVerifiedPurchase(accountId, productId) : false,
  ]);
  return { published, own, eligible };
}

export async function submitReview(accountId: string, input: {
  productId: string; rating: number; body: string; removeImage: boolean;
}, file?: File) {
  const connection = await connectDatabase();
  if (!await hasVerifiedPurchase(accountId, input.productId)) throw new ReviewError("A retained item from a delivered order is required to review this product.");
  const [image] = file ? await normalizeProductImages([file]) : [];
  await Promise.all([ProductReview.init(), ProductImage.init()]);
  await connection.transaction(async (session) => {
    if (!await Product.exists({ _id: input.productId, status: "active" }).session(session)) {
      throw new ReviewError("This product is unavailable.");
    }
    if (!await hasVerifiedPurchase(accountId, input.productId, session)) throw new ReviewError("Your verified purchase is no longer eligible.");
    const review = await ProductReview.findOne({ productId: input.productId, accountId }).session(session)
      ?? new ProductReview({ productId: input.productId, accountId });
    const previous = review.imageId;
    if (image) {
      const [newImage] = await ProductImage.create([{ data: image }], { session });
      review.imageId = newImage._id;
    } else if (input.removeImage) {
      review.imageId = null;
    }
    review.set({ rating: input.rating, body: input.body, status: "pending" });
    await review.save({ session });
    if (previous && (image || input.removeImage)) await ProductImage.deleteOne({ _id: previous }).session(session);
  });
}

export async function moderateReview(id: string, status: "approved" | "rejected", revision: Date) {
  await connectDatabase();
  return Boolean(await ProductReview.findOneAndUpdate({ _id: id, status: "pending", updatedAt: revision }, { status }));
}

export async function publicReviewPhoto(imageId: string) {
  const review = await ProductReview.findOne({ imageId, status: "approved" }).select("productId").lean();
  return review && await Product.exists({ _id: review.productId, status: "active" });
}
