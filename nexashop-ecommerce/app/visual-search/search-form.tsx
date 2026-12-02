"use client";

import { useActionState } from "react";
import { findSimilarImage } from "../advanced-actions";
import { buttonClass, fieldClass } from "../components/form-styles";
import { ProductGrid } from "../products/product-grid";

export function SearchForm() {
  const [state, action, pending] = useActionState(findSimilarImage, {});
  return (
    <>
      <form action={action} className="my-6 grid gap-4 rounded-2xl border border-white/15 bg-[#222c1e] p-5">
        <label className="font-semibold">Reference photo
          <input className={fieldClass} name="reference" type="file" accept="image/jpeg,image/png,image/webp" required />
        </label>
        <p className="text-sm text-[#d3d7c7]">JPEG, PNG or WebP, up to 1.5 MB. The uploaded photo is used for this search only.</p>
        {state.error && <p role="alert" className="text-[#ffc3ae]">{state.error}</p>}
        <div><button className={buttonClass} disabled={pending}>{pending ? "Comparing photos…" : "Find similar products"}</button></div>
      </form>
      {state.products && (
        <section aria-live="polite" aria-labelledby="visual-results">
          <h2 id="visual-results" className="mb-4 text-2xl font-semibold">Visually similar products</h2>
          {state.products.length ? <ProductGrid products={state.products} /> : <p className="text-[#d3d7c7]">No similar in-stock products were found.</p>}
        </section>
      )}
    </>
  );
}
