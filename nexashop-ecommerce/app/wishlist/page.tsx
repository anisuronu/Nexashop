import type { Metadata } from "next";
import Link from "next/link";
import { shoppingIdentity } from "../../lib/server/shopping/identity";
import { wishlistView } from "../../lib/server/shopping/selection";
import { hasStock } from "../../lib/catalogue";
import { ActionForm } from "../components/action-form";
import { buttonClass } from "../components/form-styles";
import { SiteHeader } from "../components/site-header";
import { ProductCard } from "../products/product-grid";
import { LookOptions } from "../products/look-options";
import { changeSavedLook, changeWishlist } from "../shopping-actions";
import { getCurrentUser } from "../../lib/server/session";
import { PriceWatch } from "../products/size-and-watch";

export const metadata: Metadata = { title: "Wishlist · Nexashop" };

export default async function WishlistPage() {
  const { saved, looks } = await wishlistView(await shoppingIdentity());
  const user = await getCurrentUser();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10 sm:py-14">
        <h1 className="font-serif text-5xl">Wishlist</h1>
        {saved.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-white/15 p-6">
            <p className="mb-5 text-[#d3d7c7]">Save a product to find it here later.</p>
            <Link href="/products" className={buttonClass}>Browse the shop</Link>
          </div>
        ) : (
          <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
            {saved.map(({ product, productId }) => (
              <li key={productId} className="min-w-0 space-y-3">
                {product ? <ProductCard product={product} /> : <p className="rounded-xl border border-white/15 p-4 text-sm">Unavailable product</p>}
                {product && user && <PriceWatch productId={product.id} />}
                <ActionForm action={changeWishlist} label="Remove" secondary>
                  <input type="hidden" name="operation" value="remove" />
                  <input type="hidden" name="productId" value={productId} />
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
        {looks.length > 0 && (
          <section className="mt-10" aria-labelledby="saved-looks">
            <h2 id="saved-looks" className="mb-5 font-serif text-3xl">Saved outfits</h2>
            <div className="grid gap-4">
              {looks.map((look) => (
                <details key={look.id} className="rounded-2xl border border-white/15 p-5">
                  <summary className="cursor-pointer break-words font-semibold">{look.name}</summary>
                  <div className="mt-4 grid gap-4">
                    {look.catalogue.length === look.products.length && look.catalogue.every(hasStock) ? (
                      <LookOptions products={look.catalogue} />
                    ) : <p className="text-[#d3d7c7]">Some items are currently unavailable.</p>}
                    <ActionForm action={changeSavedLook} label="Remove outfit" secondary>
                      <input type="hidden" name="operation" value="remove" />
                      <input type="hidden" name="lookId" value={look.id} />
                    </ActionForm>
                  </div>
                </details>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
