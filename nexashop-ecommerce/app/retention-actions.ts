"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { suggestSize } from "../lib/size-guide";
import type { ActionState } from "../lib/shopping";
import { CatalogueError } from "../lib/server/catalogue/mutations";
import { Product } from "../lib/server/catalogue/models";
import { serializeProduct } from "../lib/server/catalogue/queries";
import { idSchema } from "../lib/server/catalogue/validation";
import { connectDatabase } from "../lib/server/database";
import { markAlertsRead, subscribe, unsubscribe } from "../lib/server/retention/alerts";
import { moderateReview, ReviewError, submitReview } from "../lib/server/retention/reviews";
import { requireUser } from "../lib/server/session";

const skuSchema = z.string().regex(/^[A-Z0-9][A-Z0-9_-]{0,39}$/);
const watch = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("price"), productId: idSchema }),
  z.object({ kind: z.literal("stock"), productId: idSchema, sku: skuSchema }),
]);
const measure = z.string().trim().transform((value) => value ? Number(value) : undefined).pipe(z.number().min(20).max(400).optional());

function failed(error: unknown): ActionState {
  if (error instanceof ReviewError || error instanceof CatalogueError) return { error: error.message };
  console.error("Retention action failed.", error instanceof Error ? error.name : "Unknown error");
  return { error: "Could not complete this change. Try again." };
}

export async function watchProduct(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/alerts");
  const input = watch.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Choose an available alert option." };
  try {
    const { productId, kind } = input.data;
    if (!await subscribe(user.id, productId, kind, kind === "stock" ? input.data.sku : "")) {
      return { error: "This alert is no longer available." };
    }
  } catch (error) { return failed(error); }
  revalidatePath("/alerts");
  return { success: "Watching. Updates will appear in your alerts." };
}

export async function changeAlerts(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/alerts");
  try {
    if (form.get("operation") === "read") {
      await markAlertsRead(user.id);
    } else {
      const id = idSchema.safeParse(form.get("id"));
      if (!id.success || form.get("operation") !== "remove") return { error: "Choose a valid alert." };
      await unsubscribe(user.id, id.data);
    }
  } catch (error) { return failed(error); }
  revalidatePath("/alerts");
  return { success: "Alerts updated." };
}

export async function recommendSize(_: ActionState, form: FormData): Promise<ActionState> {
  const input = z.object({
    productId: idSchema, chestCm: measure, waistCm: measure, fit: z.enum(["regular", "relaxed"]),
  }).safeParse(Object.fromEntries(form));

  if (!input.success || (!input.data.chestCm && !input.data.waistCm)) {
    return { error: "Enter at least one body measurement in centimetres." };
  }
  try {
    await connectDatabase();
    const product = await Product.findOne({ _id: input.data.productId, status: "active" }).lean();
    const variant = product && suggestSize(serializeProduct(product).variants, input.data, input.data.fit === "relaxed");
    return variant
      ? { success: "Suggested size " + variant.size + " in " + variant.color + " · " + variant.sku }
      : { error: "No in-stock size matches the measurements provided." };
  } catch (error) { return failed(error); }
}

export async function writeReview(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/account");
  const input = z.object({
    productId: idSchema,
    rating: z.string().regex(/^[1-5]$/).transform(Number),
    body: z.string().trim().min(20, "Write at least 20 characters.").max(600),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  const photo = form.get("photo");
  try {
    await submitReview(user.id, { ...input.data, removeImage: form.get("removeImage") === "on" }, photo instanceof File && photo.size ? photo : undefined);
  } catch (error) { return failed(error); }
  revalidatePath("/products", "layout");
  revalidatePath("/admin/reviews");
  return { success: "Review submitted for moderation." };
}

export async function setReviewStatus(_: ActionState, form: FormData): Promise<ActionState> {
  if ((await requireUser("/admin")).role !== "admin") return { error: "Administrator access required." };
  const input = z.object({ id: idSchema, status: z.enum(["approved", "rejected"]), revision: z.iso.datetime() }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Choose a valid review decision." };
  try {
    if (!await moderateReview(input.data.id, input.data.status, new Date(input.data.revision))) {
      return { error: "This review changed. Reload the queue before deciding." };
    }
  } catch (error) { return failed(error); }
  revalidatePath("/admin/reviews");
  revalidatePath("/products", "layout");
  return { success: "Review updated." };
}
