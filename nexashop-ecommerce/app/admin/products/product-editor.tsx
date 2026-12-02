"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { attributeLabels, collections, imageURL, productStatuses, type CatalogueProduct, type ProductVariant } from "../../../lib/catalogue";
import { updateProduct } from "../catalogue-actions";
import { ActionForm } from "../../components/action-form";
import { fieldClass, secondaryClass } from "../../components/form-styles";

type Options = { id: string; name: string; parentId: string | null }[];

function priceValue(poisha?: number | null) {
  return poisha == null ? "" : (poisha / 100).toFixed(2);
}

export function ProductEditor({ product, categories }: { product?: CatalogueProduct; categories: Options }) {
  const [rows, setRows] = useState<{ key: number; variant?: ProductVariant }[]>(
    product?.variants.map((variant, key) => ({ key, variant })) ?? [{ key: 0, variant: undefined }],
  );
  const nextKey = useRef(rows.length);
  const names = new Map(categories.map(({ id, name }) => [id, name]));

  function addVariant() {
    const key = nextKey.current++;
    setRows((previous) => [...previous, { key, variant: undefined }]);
  }

  return (
    <ActionForm action={updateProduct} label="Save product">
      <input name="id" type="hidden" value={product?.id ?? ""} />
      <input name="version" type="hidden" value={product?.version ?? 0} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Name<input name="name" required maxLength={100} className={fieldClass} defaultValue={product?.name} /></label>
        <label>Slug (optional)<input name="slug" maxLength={120} className={fieldClass} defaultValue={product?.slug} /></label>
        <label>Product code<input name="code" required maxLength={40} className={fieldClass} defaultValue={product?.code} /></label>
        <label>Category
          <select name="categoryId" required className={fieldClass} defaultValue={product?.categoryId ?? ""}>
            <option value="">Choose category</option>
            {categories.map(({ id, name, parentId }) => <option key={id} value={id}>{parentId ? names.get(parentId) + " / " : ""}{name}</option>)}
          </select>
        </label>
        <label>Collection
          <select name="collection" className={fieldClass} defaultValue={product?.collection ?? "Unisex"}>
            {collections.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label>Status
          <select name="status" className={fieldClass + " capitalize"} defaultValue={product?.status ?? "draft"}>
            {productStatuses.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label>Regular price (৳)<input name="price" inputMode="decimal" required className={fieldClass} defaultValue={priceValue(product?.price)} /></label>
        <label>Sale price (৳)<input name="salePrice" inputMode="decimal" className={fieldClass} defaultValue={priceValue(product?.salePrice)} /></label>
      </div>
      <label>Description<textarea rows={4} name="description" maxLength={4000} className={fieldClass} defaultValue={product?.description} /></label>
      <details className="rounded-2xl border border-white/15 p-4">
        <summary className="cursor-pointer font-semibold">Product attributes and SEO</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {Object.entries(attributeLabels).map(([key, label]) => (
            <label key={key}>{label}
              <input name={key} maxLength={300} className={fieldClass} defaultValue={product?.attributes[key as keyof typeof attributeLabels]} />
            </label>
          ))}
        </div>
      </details>
      <fieldset className="rounded-2xl border border-white/15 p-4">
        <legend className="px-2 text-lg font-semibold">Product images</legend>
        {(product?.imageIds.length ?? 0) > 0 && (
          <div className="mb-4 flex flex-wrap gap-3">
            {product?.imageIds.map((id, index) => (
              <label className="grid gap-2 text-sm" key={id}>
                <Image src={imageURL(id)} alt={"Product image " + (index + 1)} width={96} height={96} unoptimized className="size-24 rounded-lg object-cover" />
                <span><input type="checkbox" name="keepImage" value={id} defaultChecked /> Keep image {index + 1}</span>
              </label>
            ))}
          </div>
        )}
        <label className="block">Upload images
          <input name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" className={fieldClass} />
        </label>
        <p className="mt-2 text-sm text-[#d3d7c7]">Up to 4 photos total. JPEG, PNG or WebP, max 1.5 MB per file.</p>
      </fieldset>
      <fieldset className="grid gap-4 rounded-2xl border border-white/15 p-4">
        <legend className="px-2 text-lg font-semibold">Size and colour variants</legend>
        <p className="text-sm text-[#d3d7c7]">After saving, use Inventory to add stock. A saved SKU can be archived.</p>
        {rows.map(({ key, variant }, index) => (
          <div key={key} className="grid gap-3 rounded-xl border border-white/15 p-3 sm:grid-cols-3">
            <input type="hidden" name="variantKey" value={key} />
            <label>SKU <span className="sr-only">for variant {index + 1}</span>
              <input name={"sku-" + key} required maxLength={40} readOnly={Boolean(variant)} defaultValue={variant?.sku} className={fieldClass} />
            </label>
            <label>Size<input name={"size-" + key} required maxLength={100} defaultValue={variant?.size} className={fieldClass} /></label>
            <label>Colour<input name={"color-" + key} required maxLength={100} defaultValue={variant?.color} className={fieldClass} /></label>
            <label>Garment chest (cm)<input name={"chestCm-" + key} type="number" min={20} max={400} step="any" defaultValue={variant?.chestCm ?? ""} className={fieldClass} /></label>
            <label>Garment waist (cm)<input name={"waistCm-" + key} type="number" min={20} max={400} step="any" defaultValue={variant?.waistCm ?? ""} className={fieldClass} /></label>
            {variant ? (
              <label className="text-sm sm:col-span-3">
                <input type="checkbox" name={"archived-" + key} defaultChecked={variant.archived} /> Archive variant
              </label>
            ) : rows.length > 1 && (
              <div className="sm:col-span-3">
                <button type="button" className={secondaryClass} onClick={() => setRows(rows.filter((row) => row.key !== key))}>Remove variant {index + 1}</button>
              </div>
            )}
          </div>
        ))}
        {rows.length < 30 && <div><button type="button" className={secondaryClass} onClick={addVariant}>Add another variant</button></div>}
      </fieldset>
    </ActionForm>
  );
}
