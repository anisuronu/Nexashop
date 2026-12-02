import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { money } from "../../lib/catalogue";
import { redeemablePoints } from "../../lib/rewards";
import { Wallet } from "../../lib/server/rewards/models";
import { quoteCart } from "../../lib/server/orders/quote";
import { requireUser } from "../../lib/server/session";
import { shoppingIdentity } from "../../lib/server/shopping/identity";
import { readList } from "../../lib/server/shopping/store";
import { buttonClass } from "../components/form-styles";
import { SiteHeader } from "../components/site-header";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout · Nexashop" };

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const { cart, couponCode } = await readList(await shoppingIdentity());
  const quote = await quoteCart(cart, couponCode);
  const wallet = await Wallet.findById(user.id).select("balance").lean();
  const maxPoints = redeemablePoints(wallet?.balance ?? 0, quote.total);
  const canOrder = quote.lines.length > 0 && quote.lines.every(({ available }) => available);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10">
        <h1 className="font-serif text-5xl">Checkout</h1>
        {canOrder ? (
          <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <section className="rounded-2xl border border-white/15 bg-[#222c1e] p-5 sm:p-6" aria-label="Delivery and payment">
              <CheckoutForm name={user.name} signature={quote.signature} requestKey={randomUUID()} rates={quote.rates}
                subtotal={quote.subtotal} total={quote.total} promotion={quote.discount?.name} maxPoints={maxPoints} />
              {quote.couponMessage && <p className="mt-4 text-sm text-[#ffc3ae]">{quote.couponMessage}</p>}
            </section>
            <aside className="self-start rounded-2xl border border-white/15 p-5">
              <h2 className="text-xl font-semibold">Order summary</h2>
              <ul className="mt-4 space-y-4">
                {quote.lines.map(({ product, sku, quantity, price, variant, discount }) => (
                  <li key={sku} className="flex justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-semibold">{product?.name}</p>
                      <p className="mt-1 text-sm text-[#d3d7c7]">{variant?.size} · {variant?.color} · Qty {quantity}</p>
                    </div>
                    <span className="shrink-0">{money((price ?? 0) * quantity - discount)}</span>
                  </li>
                ))}
              </ul>
              <Link href="/cart" className="mt-6 inline-flex text-sm font-semibold text-[#e1ed9d] underline">Edit cart</Link>
            </aside>
          </div>
        ) : (
          <div className="mt-7 rounded-2xl border border-white/15 p-5">
            <p className="mb-4 text-[#d3d7c7]">{quote.lines.length ? "Review unavailable items in your cart before checkout." : "Your cart is empty."}</p>
            <Link href="/cart" className={buttonClass}>View cart</Link>
          </div>
        )}
      </main>
    </>
  );
}
