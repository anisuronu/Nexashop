import Link from "next/link";
import type { CatalogueProduct } from "../../lib/catalogue";
import { ActionForm } from "../components/action-form";
import { fieldClass } from "../components/form-styles";
import { recommendSize, watchProduct } from "../retention-actions";

export function SizeGuide({ product }: { product: CatalogueProduct }) {
  const chest = product.variants.some((variant) => !variant.archived && variant.chestCm != null);
  const waist = product.variants.some((variant) => !variant.archived && variant.waistCm != null);
  if (!chest && !waist) return null;
  return (
    <details className="mt-5 rounded-2xl border border-white/15 p-4">
      <summary className="cursor-pointer font-semibold">Find your size</summary>
      <div className="mt-4">
        <p className="mb-4 text-sm text-[#d3d7c7]">Compare your body measurements with the garment measurements for available sizes.</p>
        <ActionForm action={recommendSize} label="Suggest a size" secondary>
          <input type="hidden" name="productId" value={product.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            {chest ? <label>Chest circumference (cm)<input name="chestCm" type="number" min={20} max={400} step="any" className={fieldClass} /></label>
              : <input type="hidden" name="chestCm" value="" />}
            {waist ? <label>Waist circumference (cm)<input name="waistCm" type="number" min={20} max={400} step="any" className={fieldClass} /></label>
              : <input type="hidden" name="waistCm" value="" />}
            <label>Fit preference<select name="fit" className={fieldClass}><option value="regular">Regular</option><option value="relaxed">Relaxed</option></select></label>
          </div>
        </ActionForm>
      </div>
    </details>
  );
}

export function PriceWatch({ productId }: { productId: string }) {
  return (
    <ActionForm action={watchProduct} label="Watch price drops" secondary>
      <input type="hidden" name="kind" value="price" /><input type="hidden" name="productId" value={productId} />
    </ActionForm>
  );
}

export function ProductAlerts({ product, signedIn }: { product: CatalogueProduct; signedIn: boolean }) {
  if (!signedIn) return <Link href="/login?next=/alerts" className="mt-4 inline-flex text-sm font-semibold text-[#e1ed9d] underline">Sign in for price and stock alerts</Link>;
  const exhausted = product.variants.filter((variant) => !variant.archived && variant.stock === 0);
  return (
    <details className="mt-5 rounded-2xl border border-white/15 p-4">
      <summary className="cursor-pointer font-semibold">Price and stock alerts</summary>
      <div className="mt-4 grid gap-4">
        <PriceWatch productId={product.id} />
        {exhausted.length > 0 && (
          <ActionForm action={watchProduct} label="Watch this restock" secondary>
            <input name="kind" type="hidden" value="stock" /><input name="productId" type="hidden" value={product.id} />
            <label>Sold-out variant
              <select name="sku" required defaultValue="" className={fieldClass}>
                <option value="">Choose a size and colour</option>
                {exhausted.map(({ sku, size, color }) => <option value={sku} key={sku}>{size} · {color}</option>)}
              </select>
            </label>
          </ActionForm>
        )}
        <Link href="/alerts" className="text-sm font-semibold text-[#e1ed9d] underline">View my alerts</Link>
      </div>
    </details>
  );
}
