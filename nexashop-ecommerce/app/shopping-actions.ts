"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { maxLineQuantity, type ActionState } from "../lib/shopping";
import { idSchema } from "../lib/server/catalogue/validation";
import { guestCookieName, shoppingIdentity } from "../lib/server/shopping/identity";
import { addOutfit, removeLook, saveLook, updateCart, updateWishlist } from "../lib/server/shopping/selection";
import { changeList, ShoppingError } from "../lib/server/shopping/store";

const cartInput = z.object({
  productId: idSchema,
  sku: z.string().regex(/^[A-Z0-9][A-Z0-9_-]{0,39}$/),
  operation: z.enum(["add", "set", "remove"]),
  quantity: z.string().regex(/^\d{1,2}$/).transform(Number)
    .refine((quantity) => quantity > 0 && quantity <= maxLineQuantity),
});

function shoppingError(error: unknown): ActionState {
  if (error instanceof ShoppingError) return { error: error.message };
  console.error("Shopping list update failed.", error instanceof Error ? error.name : "Unknown error");
  return { error: "Could not save your changes. Try again in a moment." };
}

export async function changeCart(_: ActionState, form: FormData): Promise<ActionState> {
  const operation = form.get("operation");
  const parsed = cartInput.safeParse({
    productId: form.get("productId"),
    sku: form.get("sku"),
    operation,
    quantity: operation === "remove" ? "1" : form.get("quantity"),
  });
  if (!parsed.success) return { error: "Choose a size and colour and enter a quantity from 1 to 99." };

  try {
    const identity = await shoppingIdentity(operation !== "remove");
    const input = parsed.data;
    if (identity) {
      await updateCart(identity, {
        productId: input.productId,
        sku: input.sku,
        quantity: input.operation === "remove" ? 0 : input.quantity,
      }, input.operation === "add" ? "add" : "set");
    }
  } catch (error) {
    return shoppingError(error);
  }

  revalidatePath("/cart");
  return {
    success: operation === "remove" ? "Removed from cart." : operation === "set" ? "Quantity updated." : "Added to cart.",
  };
}

export async function changeWishlist(_: ActionState, form: FormData): Promise<ActionState> {
  const productId = idSchema.safeParse(form.get("productId"));
  const operation = form.get("operation");
  if (!productId.success || (operation !== "save" && operation !== "remove")) {
    return { error: "Select a valid product." };
  }

  try {
    const identity = await shoppingIdentity(operation === "save");
    if (identity) await updateWishlist(identity, productId.data, operation === "save");
  } catch (error) {
    return shoppingError(error);
  }

  revalidatePath("/wishlist");
  return { success: operation === "save" ? "Saved to wishlist." : "Removed from wishlist." };
}

export async function mergeGuestShopping() {
  try {
    const identity = await shoppingIdentity();
    if (!identity?.previousGuest) return;
    await changeList(identity, async () => {});
    (await cookies()).delete(guestCookieName);
    revalidatePath("/cart");
    revalidatePath("/wishlist");
  } catch {
    // The guest cookie remains usable, so a later cart or wishlist write can retry the merge.
  }
}

const lookProducts = z.array(idSchema).min(2).max(4).refine((ids) => new Set(ids).size === ids.length);

export async function addLookToCart(_: ActionState, form: FormData): Promise<ActionState> {
  const ids = lookProducts.safeParse(form.getAll("productId"));
  if (!ids.success) return { error: "Choose a valid outfit." };
  const skuSchema = z.string().regex(/^[A-Z0-9][A-Z0-9_-]{0,39}$/);
  const lines = [];
  for (const productId of ids.data) {
    const sku = skuSchema.safeParse(form.get("sku-" + productId));
    if (!sku.success) return { error: "Choose a size and colour for every item." };
    lines.push({ productId, sku: sku.data, quantity: 1 });
  }
  try {
    const identity = await shoppingIdentity(true);
    if (identity) await addOutfit(identity, lines);
  } catch (error) {
    return shoppingError(error);
  }
  revalidatePath("/cart");
  return { success: "Outfit added to cart." };
}

export async function changeSavedLook(_: ActionState, form: FormData): Promise<ActionState> {
  const operation = form.get("operation");
  try {
    if (operation === "save") {
      const ids = lookProducts.safeParse(form.getAll("productId"));
      if (!ids.success) return { error: "Choose a valid outfit." };
      const identity = await shoppingIdentity(true);
      if (identity) await saveLook(identity, ids.data);
    } else if (operation === "remove") {
      const id = z.string().regex(/^[0-9a-f]{64}$/).safeParse(form.get("lookId"));
      if (!id.success) return { error: "Choose a valid saved outfit." };
      const identity = await shoppingIdentity();
      if (identity) await removeLook(identity, id.data);
    } else {
      return { error: "Choose a valid outfit action." };
    }
  } catch (error) {
    return shoppingError(error);
  }
  revalidatePath("/wishlist");
  return { success: operation === "save" ? "Outfit saved to wishlist." : "Outfit removed." };
}
