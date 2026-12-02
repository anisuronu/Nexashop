import { randomBytes } from "node:crypto";
import { Types, type ClientSession } from "mongoose";
import { canCancel, fulfilmentLabels, fulfilmentSteps, returnableQuantity, type FulfilmentStatus } from "../../orders";
import { adjustStockInSession, CatalogueError } from "../catalogue/mutations";
import { InventoryMovement, Product } from "../catalogue/models";
import { connectDatabase } from "../database";
import type { ShoppingIdentity } from "../shopping/identity";
import { changeList } from "../shopping/store";
import { Order } from "./model";
import { quoteCart } from "./quote";
import type { CheckoutInput, ResolveReturnInput, ReturnInput } from "./validation";
import { allocateDiscount, allocatedRefund } from "../../promotions";
import { pointValue, redeemablePoints } from "../../rewards";
import { Coupon } from "../promotions/models";
import { consumeCoupon, releaseCoupon } from "../promotions/queries";
import { CatalogueAlert } from "../retention/models";
import { Ledger, Wallet } from "../rewards/models";
import { ensureWallet, registerPurchase, restoreCancelledPoints, RewardsError, settleRewards } from "../rewards/service";

export class OrderError extends Error {}

type Actor = { id: string; admin: boolean };

async function prepareOrderWrites() {
  const connection = await connectDatabase();
  await Promise.all([Order.init(), Product.init(), InventoryMovement.init(), Coupon.init(), CatalogueAlert.init(), Wallet.init(), Ledger.init()]);
  return connection;
}

export async function placeOrder(accountId: string, identity: ShoppingIdentity, input: CheckoutInput) {
  if (identity.owner !== "user:" + accountId) throw new OrderError("Sign in to place an order.");
  await prepareOrderWrites();
  await ensureWallet(accountId);

  return changeList(identity, async (list, session) => {
    const previous = await Order.findOne({ accountId, requestKey: input.requestKey }).select("_id").session(session);
    if (previous) return String(previous._id);

    const quote = await quoteCart(list.cart, list.couponCode, session);
    if (quote.lines.length === 0) throw new OrderError("Your cart is empty.");
    if (quote.lines.some((line) => !line.available)) {
      throw new OrderError("One or more items are unavailable. Update your cart before placing the order.");
    }
    if (quote.signature !== input.signature) {
      throw new OrderError("Your cart or the delivery price changed. Reload checkout to review the updated total.");
    }
    if (input.points > redeemablePoints(Number.POSITIVE_INFINITY, quote.total)) {
      throw new OrderError("Points can cover up to half the discounted merchandise total.");
    }
    const orderId = new Types.ObjectId();
    const number = "NX-" + randomBytes(6).toString("hex").toUpperCase();
    await registerPurchase(accountId, number, input.points, session);
    const pointShares = allocateDiscount(input.points * pointValue,
      quote.lines.map((line) => (line.price ?? 0) * line.quantity - line.discount));
    if (quote.discount?.kind === "coupon" && !await consumeCoupon(quote.discount.id, session)) {
      throw new OrderError("This coupon is no longer available. Reload checkout for a new quote.");
    }

    const items = [];
    for (const [index, line] of quote.lines.entries()) {
      if (!line.variant || !line.product || line.price === null) {
        throw new OrderError("A product changed. Review your cart and try again.");
      }
      await adjustStockInSession({
        productId: line.productId,
        sku: line.sku,
        delta: -line.quantity,
        reason: "Reserved for order " + number,
      }, accountId, session, true);
      items.push({
        productId: new Types.ObjectId(line.productId),
        name: line.product.name,
        sku: line.sku,
        size: line.variant.size,
        color: line.variant.color,
        unitPrice: line.price,
        netPrice: line.price * line.quantity - line.discount - pointShares[index],
        pointsValue: pointShares[index],
        quantity: line.quantity,
        returnedQuantity: 0,
      });
    }

    const shippingFee = quote.rates[input.zone];
    const [order] = await Order.create([{
      _id: orderId,
      accountId,
      orderNumber: number,
      requestKey: input.requestKey,
      status: "placed",
      currency: "BDT",
      subtotal: quote.subtotal,
      shippingFee,
      total: quote.total - input.points * pointValue + shippingFee,
      rewards: { spent: input.points, restored: 0, earned: 0, referralReversed: false },
      promotion: quote.discount && { id: quote.discount.id, kind: quote.discount.kind, name: quote.discount.name, amount: quote.discount.amount },
      delivery: { name: input.name, phone: input.phone, address: input.address, district: input.district, zone: input.zone },
      payment: { method: "cod", status: "pending", collectedAmount: 0, refundedAmount: 0 },
      items,
      events: [{ at: new Date(), label: "Order placed", actorId: accountId }],
    }], { session });

    list.cart = [];
    list.couponCode = "";
    return String(order._id);
  });
}

async function loadOrder(orderId: string, actor: Actor, session: ClientSession) {
  const order = await Order.findOne({ _id: orderId, ...(actor.admin ? {} : { accountId: actor.id }) }).session(session);
  if (!order) throw new OrderError("Order not found.");
  return order;
}

export async function cancelOrder(orderId: string, reason: string, actor: Actor) {
  const connection = await prepareOrderWrites();
  await connection.transaction(async (session) => {
    const order = await loadOrder(orderId, actor, session);
    if (order.status === "cancelled") return;
    if (!canCancel(order.status, actor.admin)) throw new OrderError("This order can no longer be cancelled.");

    for (const item of order.items) {
      await adjustStockInSession({
        productId: String(item.productId),
        sku: item.sku,
        delta: item.quantity,
        reason: "Cancellation of order " + order.orderNumber,
      }, actor.id, session);
    }
    order.status = "cancelled";
    await restoreCancelledPoints(order.accountId, order.orderNumber, order.rewards, session);
    if (order.promotion?.kind === "coupon") await releaseCoupon(order.promotion.id, session);
    order.payment.status = "cancelled";
    order.events.push({ at: new Date(), label: "Order cancelled", detail: reason, actorId: actor.id });
    await order.save({ session });
  });
}

export async function advanceOrder(orderId: string, status: FulfilmentStatus, collectedCash: boolean, actor: Actor) {
  if (!actor.admin) throw new OrderError("Administrator access required.");
  const connection = await prepareOrderWrites();
  await connection.transaction(async (session) => {
    const order = await loadOrder(orderId, actor, session);
    if (order.status === status) return;
    if (fulfilmentSteps[order.status] !== status) throw new OrderError("This fulfilment step is no longer available.");
    if (status === "delivered") {
      if (order.total > 0 && !collectedCash) throw new OrderError("Confirm that the courier collected the full cash amount.");
      order.payment.status = "collected";
      order.payment.collectedAmount = order.total;
      await settleRewards(order.accountId, order.orderNumber, order.items, order.rewards, session);
    }

    order.status = status;
    order.events.push({ at: new Date(), label: fulfilmentLabels[status], actorId: actor.id });
    await order.save({ session });
  });
}

export async function requestReturn(input: ReturnInput, accountId: string) {
  const connection = await prepareOrderWrites();
  await connection.transaction(async (session) => {
    const order = await loadOrder(input.orderId, { id: accountId, admin: false }, session);
    if (order.returns.some(({ requestId }) => requestId === input.requestId)) return;
    if (order.status !== "delivered") throw new OrderError("Return requests open after delivery.");
    const item = order.items.find(({ sku }) => sku === input.sku);
    if (!item || input.quantity > returnableQuantity(item, order.returns)) {
      throw new OrderError("The requested quantity exceeds the items available to return.");
    }

    const now = new Date();
    order.returns.push({
      requestId: input.requestId, sku: input.sku, quantity: input.quantity, reason: input.reason,
      status: "requested", refund: 0, requestedAt: now,
    });
    order.events.push({ at: now, label: "Return requested", detail: item.sku + " × " + input.quantity, actorId: accountId });
    await order.save({ session });
  });
}

export async function reviewReturn(input: ResolveReturnInput, actor: Actor) {
  if (!actor.admin) throw new OrderError("Administrator access required.");
  const connection = await prepareOrderWrites();
  await connection.transaction(async (session) => {
    const order = await loadOrder(input.orderId, actor, session);
    const request = order.returns.find(({ requestId }) => requestId === input.requestId);
    if (!request || order.status !== "delivered") throw new OrderError("Return request not found.");
    if (request.status === input.resolution) return;
    if (request.status !== "requested") throw new OrderError("This return has already been reviewed.");

    if (input.resolution === "approved") {
      const item = order.items.find(({ sku }) => sku === request.sku);
      if (!item || request.quantity > item.quantity - item.returnedQuantity) {
        throw new OrderError("The returned quantity is no longer valid.");
      }
      const net = item.netPrice ?? item.quantity * item.unitPrice;
      const refund = allocatedRefund(net, item.quantity, item.returnedQuantity + request.quantity)
        - allocatedRefund(net, item.quantity, item.returnedQuantity);
      if (!input.refundedCash) {
        throw new OrderError(refund > 0
          ? "Confirm that the returned items were received and the cash refund was issued."
          : "Confirm that the returned items were received.");
      }
      if (order.payment.refundedAmount + refund > order.payment.collectedAmount) {
        throw new OrderError("The refund exceeds the cash collected.");
      }

      await adjustStockInSession({
        productId: String(item.productId),
        sku: item.sku,
        delta: request.quantity,
        reason: "Return against order " + order.orderNumber,
      }, actor.id, session);
      item.returnedQuantity += request.quantity;
      request.refund = refund;
      if (refund > 0) {
        order.payment.refundedAmount += refund;
        order.payment.status = order.payment.refundedAmount === order.payment.collectedAmount ? "refunded" : "partially_refunded";
      }
      await settleRewards(order.accountId, order.orderNumber, order.items, order.rewards, session);
    }

    const now = new Date();
    request.status = input.resolution;
    request.resolvedAt = now;
    order.events.push({
      at: now,
      label: input.resolution === "approved"
        ? request.refund > 0 ? "Cash refund recorded and items restocked" : "Returned items restocked"
        : "Return declined",
      detail: request.sku + " × " + request.quantity,
      actorId: actor.id,
    });
    await order.save({ session });
  });
}

export function orderErrorMessage(error: unknown) {
  if (error instanceof OrderError || error instanceof RewardsError) return error.message;
  if (error instanceof CatalogueError) return "Inventory changed. Review the stock and try again.";
  console.error("Order update failed.", error instanceof Error ? error.name : "Unknown error");
  return "Could not save your changes. Try again.";
}
