"use client";

import { useState } from "react";
import { money, type CatalogueProduct } from "../../lib/catalogue";
import { priceBasket, type BundleRule } from "../../lib/promotions";
import { ActionForm } from "../components/action-form";
import { fieldClass } from "../components/form-styles";
import { addPromotionSelection } from "../promotion-actions";

export function BundlePicker({ rule, products }: { rule: BundleRule; products: CatalogueProduct[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const slots = rule.recipe.length
    ? rule.recipe.flatMap(({ productId, quantity }) => Array.from({ length: quantity }, () => productId))
    : Array.from({ length: rule.quantity }, () => "");
  const options = products.flatMap((product) => product.variants.filter(({ archived, stock }) => !archived && stock > 0)
    .map((variant) => ({ key: product.id + ":" + variant.sku, product, ...variant })));
  const lines = selected.flatMap((key) => {
    const item = options.find((option) => option.key === key);
    return item ? [{ productId: item.product.id, categoryId: item.product.categoryId, sku: item.sku, quantity: 1, price: item.product.salePrice ?? item.product.price }] : [];
  });
  const priced = lines.length === slots.length ? priceBasket(lines, [rule]) : null;
  const canChoose = slots.every((slot) => options.some(({ product }) => !slot || product.id === slot));

  return canChoose ? (
    <ActionForm action={addPromotionSelection} label="Add bundle to cart">
      <input type="hidden" name="bundle" value={rule.id} />
      <div className="grid gap-3 sm:grid-cols-2">
        {slots.map((productId, index) => (
          <label key={index}>Item {index + 1}
            <select required name="unit" value={selected[index] ?? ""} className={fieldClass} onChange={(event) => {
              const value = event.target.value;
              setSelected((previous) => { const next = [...previous]; next[index] = value; return next; });
            }}>
              <option value="">Choose a size and colour</option>
              {options.filter(({ product }) => !productId || product.id === productId).map((item) => (
                <option key={item.key} value={item.key}>{item.product.name} · {item.size} · {item.color} · {money(item.product.salePrice ?? item.product.price)}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {priced && <p aria-live="polite">Regular {money(priced.subtotal)} · Save {money(priced.discount?.amount ?? 0)} · Total {money(priced.total)}</p>}
    </ActionForm>
  ) : <p className="text-[#d3d7c7]">Some required variants are unavailable.</p>;
}
