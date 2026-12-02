import { createHash } from "node:crypto";
import type { ShippingZone } from "../../orders";
import type { CartLine } from "../../shopping";
import { resolveCart } from "../shopping/selection";
import type { ClientSession } from "mongoose";
import { priceBasket } from "../../promotions";
import { liveBundles, liveCoupon } from "../promotions/queries";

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

export async function priceCart(cart: CartLine[], couponCode: string, session?: ClientSession) {
  const { lines } = await resolveCart(cart, session);
  const eligible = lines.filter((line) => line.available && line.product && line.price !== null);
  const bundles = await liveBundles(session);
  const coupon = await liveCoupon(couponCode, session);
  const priced = priceBasket(eligible.map((line) => ({
    productId: line.productId, sku: line.sku, quantity: line.quantity, price: line.price!, categoryId: line.product!.categoryId,
  })), bundles, coupon);
  const shares = new Map(eligible.map((line, index) => [line.productId + ":" + line.sku, priced.discount?.shares[index] ?? 0]));
  return {
    ...priced,
    lines: lines.map((line) => ({ ...line, discount: shares.get(line.productId + ":" + line.sku) ?? 0 })),
    couponMessage: !couponCode ? "" : !coupon ? "This coupon is unavailable." : priced.subtotal < coupon.minimum
      ? "The cart does not meet this coupon's minimum." : priced.discount?.kind !== "coupon"
        ? "The coupon does not improve the current price." : "",
  };
}

export async function quoteCart(cart: CartLine[], couponCode = "", session?: ClientSession) {
  const priced = await priceCart(cart, couponCode, session);
  const rates = deliveryRates();
  const signature = createHash("sha256").update(JSON.stringify({
    rates,
    promotion: priced.discount?.id,
    items: priced.lines.map(({ productId, sku, quantity, price, discount }) => [productId, sku, quantity, price, discount]),
  })).digest("hex");
  return { ...priced, rates, signature };
}
