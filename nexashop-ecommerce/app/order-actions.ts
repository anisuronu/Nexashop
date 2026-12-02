"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "../lib/shopping";
import { requireUser } from "../lib/server/session";
import { shoppingIdentity } from "../lib/server/shopping/identity";
import { advanceOrder, cancelOrder, orderErrorMessage, placeOrder, requestReturn, reviewReturn } from "../lib/server/orders/mutations";
import { cancellationInput, checkoutInput, resolveReturnInput, returnInput, transitionInput } from "../lib/server/orders/validation";

export async function submitOrder(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/checkout");
  const parsed = checkoutInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  let orderId;
  try {
    const identity = await shoppingIdentity();
    if (!identity) return { error: "Sign in before placing an order." };
    orderId = await placeOrder(user.id, identity, parsed.data);
  } catch (error) {
    return { error: orderErrorMessage(error) };
  }

  revalidatePath("/cart");
  orderUpdated(orderId);
  redirect("/orders/" + orderId + "?placed=1");
}

function orderUpdated(id: string) {
  revalidatePath("/orders");
  revalidatePath("/orders/" + id);
  revalidatePath("/admin/orders");
  revalidatePath("/admin/orders/" + id);
  revalidatePath("/admin/inventory");
  revalidatePath("/products", "layout");
}

export async function cancelCustomerOrder(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/orders");
  return handleCancellation(form, { id: user.id, admin: false });
}

export async function cancelAdminOrder(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/admin");
  if (user.role !== "admin") return { error: "Administrator access required." };
  return handleCancellation(form, { id: user.id, admin: true });
}

async function handleCancellation(form: FormData, actor: { id: string; admin: boolean }) {
  const parsed = cancellationInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    await cancelOrder(parsed.data.orderId, parsed.data.reason, actor);
  } catch (error) {
    return { error: orderErrorMessage(error) };
  }
  orderUpdated(parsed.data.orderId);
  return { success: "Order cancelled and stock restored." };
}

export async function updateOrderStatus(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/admin");
  if (user.role !== "admin") return { error: "Administrator access required." };
  const parsed = transitionInput.safeParse({
    orderId: form.get("orderId"), status: form.get("status"), collectedCash: form.get("collectedCash") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    await advanceOrder(parsed.data.orderId, parsed.data.status, parsed.data.collectedCash, { id: user.id, admin: true });
  } catch (error) {
    return { error: orderErrorMessage(error) };
  }
  orderUpdated(parsed.data.orderId);
  return { success: "Order updated." };
}

export async function submitReturnRequest(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/orders");
  const parsed = returnInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    await requestReturn(parsed.data, user.id);
  } catch (error) {
    return { error: orderErrorMessage(error) };
  }
  orderUpdated(parsed.data.orderId);
  return { success: "Return request submitted." };
}

export async function resolveReturnRequest(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/admin");
  if (user.role !== "admin") return { error: "Administrator access required." };
  const parsed = resolveReturnInput.safeParse({
    orderId: form.get("orderId"), requestId: form.get("requestId"),
    resolution: form.get("resolution"), refundedCash: form.get("refundedCash") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    await reviewReturn(parsed.data, { id: user.id, admin: true });
  } catch (error) {
    return { error: orderErrorMessage(error) };
  }
  orderUpdated(parsed.data.orderId);
  return { success: parsed.data.resolution === "approved" ? "Return approved and stock restored." : "Return declined." };
}
