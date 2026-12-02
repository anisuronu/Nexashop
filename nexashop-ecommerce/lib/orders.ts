export const shippingZones = ["dhaka", "outside-dhaka"] as const;
export type ShippingZone = (typeof shippingZones)[number];

export const shippingLabels: Record<ShippingZone, string> = {
  dhaka: "Dhaka",
  "outside-dhaka": "Outside Dhaka",
};

export const fulfilmentStatuses = ["placed", "confirmed", "processing", "packed", "shipped", "delivered", "cancelled"] as const;
export type FulfilmentStatus = (typeof fulfilmentStatuses)[number];

export const fulfilmentSteps: Partial<Record<FulfilmentStatus, FulfilmentStatus>> = {
  placed: "confirmed",
  confirmed: "processing",
  processing: "packed",
  packed: "shipped",
  shipped: "delivered",
};

export const fulfilmentLabels: Record<FulfilmentStatus, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const paymentStatuses = ["pending", "collected", "cancelled", "partially_refunded", "refunded"] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];

export const paymentLabels: Record<PaymentStatus, string> = {
  pending: "Awaiting cash",
  collected: "Cash collected",
  cancelled: "Cancelled",
  partially_refunded: "Partially refunded",
  refunded: "Refunded",
};

export function paymentLabel(status: PaymentStatus, total: number) {
  return total === 0 && (status === "pending" || status === "collected") ? "No cash due" : paymentLabels[status];
}

export const returnStatuses = ["requested", "approved", "rejected"] as const;

export function canCancel(status: FulfilmentStatus, admin = false) {
  return status === "placed" || status === "confirmed" || (admin && (status === "processing" || status === "packed"));
}

export function returnableQuantity(
  item: { sku: string; quantity: number; returnedQuantity: number },
  returns: { sku: string; quantity: number; status: string }[],
) {
  const pending = returns.reduce((sum, request) => sum + (
    request.status === "requested" && item.sku === request.sku ? request.quantity : 0
  ), 0);
  return item.quantity - item.returnedQuantity - pending;
}

const dateFormat = new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

export function orderDate(date: Date) {
  return dateFormat.format(date);
}
