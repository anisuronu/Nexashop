import { createHash } from "node:crypto";
import type { ShippingZone } from "../../orders";
import type { CartLine } from "../../shopping";
import { resolveCart } from "../shopping/selection";
import type { ClientSession } from "mongoose";

export function deliveryRates(): Record<ShippingZone, number> {
  return {
    dhaka: configuredRate("NEXASHOP_DHAKA_DELIVERY_POISHA", 6000),
    "outside-dhaka": configuredRate("NEXASHOP_OUTSIDE_DHAKA_DELIVERY_POISHA", 12000),
  };
}

function configuredRate(name: string, fallback: number) {
  const value = process.env[name];
  if (!value) return fallback;
  if (!/^\d{1,7}$/.test(value)) throw new Error("Invalid delivery fee configuration.");
  return Number(value);
}

export async function quoteCart(cart: CartLine[], session?: ClientSession) {
  const { lines, subtotal } = await resolveCart(cart, session);
  const rates = deliveryRates();
  const signature = createHash("sha256").update(JSON.stringify({
    rates,
    items: lines.map(({ productId, sku, quantity, price }) => [productId, sku, quantity, price]),
  })).digest("hex");
  return { lines, subtotal, rates, signature };
}
