import Link from "next/link";
import { money, type CatalogueProduct } from "../../lib/catalogue";
import { ActionForm } from "../components/action-form";
import { fieldClass } from "../components/form-styles";
import { addLookToCart, changeSavedLook } from "../shopping-actions";
import { ProductPhoto } from "./product-image";

export function LookOptions({ products, allowSave = false }: { products: CatalogueProduct[]; allowSave?: boolean }) {
  const total = products.reduce((sum, item) => sum + (item.salePrice ?? item.price), 0);
  return (
    <div className="grid gap-4">
      <ActionForm action={addLookToCart} label="Add outfit to cart">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <div key={product.id} className="min-w-0">
              <Link href={"/products/" + encodeURIComponent(product.slug)} className="block hover:underline">
                <ProductPhoto id={product.imageIds[0]} name={product.name} />
                <p className="mt-2 break-words font-semibold">{product.name}</p>
                <p className="text-sm">{money(product.salePrice ?? product.price)}</p>
              </Link>
              <input type="hidden" name="productId" value={product.id} />
              <label className="mt-2 block text-sm font-semibold">Size and colour
                <select name={"sku-" + product.id} required defaultValue="" className={fieldClass}>
                  <option value="">Choose an option</option>
                  {product.variants.filter(({ archived, stock }) => !archived && stock > 0).map(({ sku, size, color }) => (
                    <option value={sku} key={sku}>{size} · {color}</option>
                  ))}
                </select>
              </label>
            </div>
          ))}
        </div>
        <p className="font-semibold">Outfit total {money(total)}</p>
      </ActionForm>
      {allowSave && (
        <ActionForm action={changeSavedLook} label="Save outfit" secondary>
          <input type="hidden" name="operation" value="save" />
          {products.map(({ id }) => <input key={id} type="hidden" name="productId" value={id} />)}
        </ActionForm>
      )}
    </div>
  );
}
