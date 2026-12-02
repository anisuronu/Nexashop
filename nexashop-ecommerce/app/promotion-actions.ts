"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState, CartLine } from "../lib/shopping";
import { priceBasket } from "../lib/promotions";
import { idSchema } from "../lib/server/catalogue/validation";
import { PromotionError, couponCode, saveBundle, saveCoupon } from "../lib/server/promotions/configuration";
import { liveBundles, liveCoupon } from "../lib/server/promotions/queries";
import { requireUser } from "../lib/server/session";
import { shoppingIdentity } from "../lib/server/shopping/identity";
import { addOutfit, resolveCart } from "../lib/server/shopping/selection";
import { changeList, ShoppingError } from "../lib/server/shopping/store";

function failed(error: unknown): ActionState {
  if (error instanceof PromotionError || error instanceof ShoppingError) return { error: error.message };
  if (error && typeof error === "object" && "code" in error && error.code === 11000) return { error: "That coupon code already exists." };
  console.error("Promotion update failed.", error instanceof Error ? error.name : "Unknown error");
  return { error: "Could not complete this change. Try again." };
}

export async function updatePromotion(_: ActionState, form: FormData): Promise<ActionState> {
  if ((await requireUser("/admin")).role !== "admin") return { error: "Administrator access required." };
  try {
    if (form.get("type") === "coupon") await saveCoupon(form);
    else if (form.get("type") === "bundle") await saveBundle(form);
    else return { error: "Choose a promotion type." };
  } catch (error) {
    return failed(error);
  }
  revalidatePath("/admin/promotions");
  revalidatePath("/offers");
  return { success: "Promotion saved." };
}

export async function setCartCoupon(_: ActionState, form: FormData): Promise<ActionState> {
  const remove = form.get("operation") === "remove";
  const input = couponCode.safeParse(form.get("code"));
  if (!remove && !input.success) return { error: "Enter a valid coupon code." };
  try {
    const identity = await shoppingIdentity(!remove);
    if (identity) await changeList(identity, async (list, session) => {
      const code = remove ? "" : input.data!;
      if (code && !await liveCoupon(code, session)) throw new PromotionError("This coupon is unavailable.");
      list.couponCode = code;
    });
  } catch (error) { return failed(error); }
  revalidatePath("/cart");
  return { success: remove ? "Coupon removed." : "Coupon checked." };
}

const unit = z.string().regex(/^[0-9a-f]{24}:[A-Z0-9][A-Z0-9_-]{0,39}$/);

export async function addPromotionSelection(_: ActionState, form: FormData): Promise<ActionState> {
  const chosen = z.array(unit).min(1).max(8).safeParse(form.getAll("unit"));
  if (!chosen.success) return { error: "Choose an available variant for every item." };
  const bundleId = form.get("bundle");
  const maximum = form.get("maximum");
  if (bundleId !== null ? !idSchema.safeParse(bundleId).success : typeof maximum !== "string" || !/^\d{1,9}$/.test(maximum)) {
    return { error: "Invalid shopping selection." };
  }

  const grouped = new Map<string, CartLine>();
  for (const key of chosen.data) {
    const [productId, sku] = key.split(":");
    grouped.set(key, { productId, sku, quantity: (grouped.get(key)?.quantity ?? 0) + 1 });
  }
  const entries = [...grouped.values()];

  try {
    const identity = await shoppingIdentity(true);
    if (!identity) return { error: "Unable to open your cart." };
    await addOutfit(identity, entries, async (session) => {
      const cart = await resolveCart(entries, session);
      if (cart.lines.some((line) => !line.available)) throw new ShoppingError("One or more selected variants are no longer available.");
      const bundles = await liveBundles(session);
      const selected = bundleId ? bundles.find(({ id }) => id === bundleId) : undefined;
      if (bundleId && (!selected || chosen.data.length !== selected.quantity)) throw new PromotionError("This bundle is unavailable.");
      const result = priceBasket(cart.lines.map((line) => ({
        productId: line.productId, categoryId: line.product!.categoryId, sku: line.sku, quantity: line.quantity, price: line.price!,
      })), selected ? [selected] : bundles);
      if (bundleId && !result.discount) throw new PromotionError("The chosen items no longer qualify for this offer.");
      if (!bundleId && result.total > Number(maximum)) throw new PromotionError("Prices changed and this selection is now above your budget.");
    });
  } catch (error) { return failed(error); }
  revalidatePath("/cart");
  return { success: "Selection added to cart." };
}
