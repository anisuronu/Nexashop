import Link from "next/link";
import { listCategories } from "../../lib/server/catalogue/queries";
import { recommendationView } from "../../lib/server/advanced/personalization";
import { getCurrentUser } from "../../lib/server/session";
import { updatePreferences } from "../advanced-actions";
import { ActionForm } from "../components/action-form";
import { secondaryClass } from "../components/form-styles";
import { SiteHeader } from "../components/site-header";
import { ProductGrid } from "../products/product-grid";

export default async function RecommendationsPage() {
  const user = await getCurrentUser();
  const { preference, personalized, products } = await recommendationView(user?.id);
  const categories = user ? await listCategories() : [];

  return (
    <><SiteHeader /><main className="mx-auto max-w-6xl px-6 py-10 sm:px-10">
      <h1 className="font-serif text-5xl">For you</h1>
      {user ? (
        <details className="my-6 rounded-2xl border border-white/15 bg-[#222c1e] p-5">
          <summary className="cursor-pointer font-semibold">Recommendation preferences</summary>
          <div className="mt-5">
            <ActionForm action={updatePreferences} label="Save preferences">
              <label className="flex gap-3"><input type="checkbox" name="enabled" defaultChecked={preference?.enabled} /> Enable personalized recommendations</label>
              <label className="flex gap-3"><input type="checkbox" name="includeHistory" defaultChecked={preference?.includeHistory} /> Include my wishlist and delivered purchases</label>
              {categories.length > 0 && (
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Favourite categories (up to eight)</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {categories.map(({ id, name }) => (
                      <label key={id} className="flex gap-2">
                        <input name="categoryId" type="checkbox" value={id} defaultChecked={preference?.categoryIds.includes(id)} />{name}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </ActionForm>
          </div>
        </details>
      ) : (
        <div className="my-6 flex flex-wrap items-center gap-4">
          <p className="text-[#d3d7c7]">Sign in to choose what shapes your recommendations.</p>
          <Link href="/login?next=/recommendations" className={secondaryClass}>Sign in</Link>
        </div>
      )}
      <h2 className="mb-4 text-2xl font-semibold">{personalized ? "Selected for you" : "Recently added and in stock"}</h2>
      {products.length ? <ProductGrid products={products} /> : <p className="text-[#d3d7c7]">In-stock products will appear here.</p>}
    </main></>
  );
}
