import type { Metadata } from "next";
import Link from "next/link";
import { money } from "../../lib/catalogue";
import { maxLineQuantity } from "../../lib/shopping";
import { shoppingIdentity } from "../../lib/server/shopping/identity";
import { readList } from "../../lib/server/shopping/store";
import { priceCart } from "../../lib/server/orders/quote";
import { cartSuggestions } from "../../lib/server/retention/cart-suggestions";
import { ProductGrid } from "../products/product-grid";
import { setCartCoupon } from "../promotion-actions";
import { ActionForm } from "../components/action-form";
import { buttonClass, fieldClass } from "../components/form-styles";
import { SiteHeader } from "../components/site-header";
import { ProductPhoto } from "../products/product-image";
import { changeCart } from "../shopping-actions";

export const metadata: Metadata = { title: "Shopping cart · Nexashop" };

export default async function CartPage() {
  const { cart, couponCode } = await readList(await shoppingIdentity());
  const { lines, subtotal, discount, total, couponMessage } = await priceCart(cart, couponCode);
  const suggestions = await cartSuggestions(lines.flatMap((line) => line.product && line.available ? [line.product] : []));
  const hasUnavailable = lines.some((line) => !line.available);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10 sm:py-14">
        <h1 className="font-serif text-5xl">Shopping cart</h1>
        {lines.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-white/15 p-6">
            <p className="mb-5 text-[#d3d7c7]">Your cart is empty.</p>
            <Link href="/products" className={buttonClass}>Browse the shop</Link>
          </div>
        ) : (
          <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
            <ul className="grid gap-4">
              {lines.map((line) => (
                <li key={line.productId + ":" + line.sku} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-4 rounded-2xl border border-white/15 p-4 sm:grid-cols-[7rem_minmax(0,1fr)] sm:p-5">
                  <ProductPhoto id={line.product?.imageIds[0]} name={line.product?.name ?? "Unavailable product"} />
                  <div className="min-w-0">
                    {line.product
                      ? <Link href={"/products/" + encodeURIComponent(line.product.slug)} className="break-words text-lg font-semibold hover:underline">{line.product.name}</Link>
                      : <h2 className="text-lg font-semibold">Unavailable product</h2>}
                    {line.variant && <p className="break-words text-sm text-[#d3d7c7]">{line.variant.size} · {line.variant.color}</p>}
                    <p className="mt-1 text-sm text-[#d3d7c7]">Quantity {line.quantity}{line.price !== null && " · " + money(line.price) + " each"}</p>
                    {line.available && line.price !== null
                      ? <p className="mt-2 font-semibold">{money(line.price * line.quantity - line.discount)}{line.discount > 0 && (
                        <s className="ml-2 text-sm font-normal text-[#d3d7c7]">{money(line.price * line.quantity)}</s>
                      )}</p>
                      : <p className="mt-2 text-sm text-[#ffc3ae]">{line.stock ? "Only " + line.stock + " left. Reduce the quantity or remove this item." : "This item is unavailable."}</p>}
                    <div className="mt-4 flex flex-wrap items-end gap-3">
                      {line.stock > 0 && (
                        <ActionForm action={changeCart} label="Update quantity" secondary>
                          <input type="hidden" name="operation" value="set" />
                          <input type="hidden" name="productId" value={line.productId} />
                          <input type="hidden" name="sku" value={line.sku} />
                          <label className="block text-sm">Quantity
                            <input name="quantity" required type="number" min={1} max={Math.min(maxLineQuantity, line.stock)}
                              className={fieldClass + " max-w-24"} defaultValue={Math.min(line.quantity, line.stock)} />
                          </label>
                        </ActionForm>
                      )}
                      <ActionForm action={changeCart} label="Remove" secondary>
                        <input type="hidden" name="operation" value="remove" />
                        <input type="hidden" name="productId" value={line.productId} />
                        <input type="hidden" name="sku" value={line.sku} />
                      </ActionForm>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <aside className="self-start rounded-2xl border border-white/15 bg-[#222c1e] p-6" aria-label="Cart total">
              <h2 className="text-lg font-semibold">Cart subtotal</h2>
              <p className="mt-3 text-xl font-semibold">{money(subtotal)}</p>
              {discount && <p className="mt-2 text-sm text-[#e1ed9d]">{discount.name} · Save {money(discount.amount)}</p>}
              <p className="mt-2 text-2xl font-semibold text-[#e1ed9d]">Total {money(total)}</p>
              <div className="mt-5 border-t border-white/15 pt-4">
                <ActionForm action={setCartCoupon} label="Apply coupon" secondary>
                  <label className="text-sm">Coupon code<input name="code" className={fieldClass} required maxLength={32} defaultValue={couponCode} /></label>
                </ActionForm>
                {couponMessage && <p className="mt-2 text-sm text-[#ffc3ae]">{couponMessage}</p>}
                {couponCode && <div className="mt-3"><ActionForm action={setCartCoupon} label="Remove coupon" secondary>
                  <input name="operation" type="hidden" value="remove" />
                </ActionForm></div>}
                <p className="mt-3 text-sm text-[#d3d7c7]">The single offer with the highest savings applies.</p>
              </div>
              {hasUnavailable && <p className="mt-3 text-sm text-[#d3d7c7]">Subtotal includes items available in the requested quantities.</p>}
              <div className="mt-6 flex flex-wrap items-center gap-4">
                {!hasUnavailable && <Link href="/checkout" className={buttonClass}>Checkout</Link>}
                <Link href="/products" className="font-semibold text-[#e1ed9d] underline">Continue shopping</Link>
              </div>
            </aside>
          </div>
        )}
        {suggestions.length > 0 && <section className="mt-10" aria-labelledby="cart-suggestions">
          <h2 id="cart-suggestions" className="mb-5 font-serif text-3xl">Goes with your cart</h2>
          <ProductGrid products={suggestions} />
        </section>}
      </main>
    </>
  );
}
