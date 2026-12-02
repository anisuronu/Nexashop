import type { Metadata } from "next";
import Link from "next/link";
import { shoppingIdentity } from "../../lib/server/shopping/identity";
import { wishlistView } from "../../lib/server/shopping/selection";
import { ActionForm } from "../components/action-form";
import { buttonClass } from "../components/form-styles";
import { SiteHeader } from "../components/site-header";
import { ProductCard } from "../products/product-grid";
import { changeWishlist } from "../shopping-actions";

export const metadata: Metadata = { title: "Wishlist · Nexashop" };

export default async function WishlistPage() {
  const saved = await wishlistView(await shoppingIdentity());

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
                <ActionForm action={changeWishlist} label="Remove" secondary>
                  <input type="hidden" name="operation" value="remove" />
                  <input type="hidden" name="productId" value={productId} />
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
