import Link from "next/link";
import type { CatalogueProduct } from "../../lib/catalogue";
import { maxLineQuantity } from "../../lib/shopping";
import { ActionForm } from "../components/action-form";
import { fieldClass } from "../components/form-styles";
import { changeCart, changeWishlist } from "../shopping-actions";

export function PurchaseOptions({ product }: { product: CatalogueProduct }) {
  const availableVariants = product.variants.filter(({ archived, stock }) => !archived && stock > 0);

  return (
    <div className="mt-7 grid gap-4 rounded-2xl border border-white/15 bg-[#222c1e] p-5">
      {availableVariants.length > 0 ? (
        <ActionForm action={changeCart} label="Add to cart">
          <input type="hidden" name="operation" value="add" />
          <input type="hidden" name="productId" value={product.id} />
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
            <label className="text-sm font-semibold">Size and colour
              <select name="sku" required defaultValue="" className={fieldClass}>
                <option value="">Choose an option</option>
                {availableVariants.map(({ sku, size, color }) => <option key={sku} value={sku}>{size} · {color}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Quantity
              <input className={fieldClass} name="quantity" type="number" min={1} max={maxLineQuantity} defaultValue={1} required />
            </label>
          </div>
        </ActionForm>
      ) : <p role="status" className="text-[#d3d7c7]">All sizes and colours are sold out.</p>}
      <ActionForm action={changeWishlist} label="Save to wishlist" secondary>
        <input type="hidden" name="operation" value="save" />
        <input type="hidden" name="productId" value={product.id} />
      </ActionForm>
      <Link href="/cart" className="text-sm font-semibold text-[#e1ed9d] underline">View cart</Link>
    </div>
  );
}
