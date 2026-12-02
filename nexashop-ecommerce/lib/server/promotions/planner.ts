import type { CatalogueProduct } from "../../catalogue";
import { priceBasket, type BundleRule, type PriceLine } from "../../promotions";
import { Product } from "../catalogue/models";
import { serializeProduct } from "../catalogue/queries";
import { connectDatabase } from "../database";
import { liveBundles } from "./queries";

export async function bundleCatalogue(bundle: BundleRule) {
  await connectDatabase();
  const ids = bundle.recipe.length ? bundle.recipe.map(({ productId }) => productId) : bundle.eligibleProducts;
  const rows = await Product.find({
    status: "active",
    variants: { $elemMatch: { archived: false, stock: { $gt: 0 } } },
    $or: [{ _id: { $in: ids } }, { categoryId: { $in: bundle.eligibleCategories } }],
  }).sort({ name: 1, _id: 1 }).lean();
  return rows.map(serializeProduct);
}

type Entry = PriceLine & { product: CatalogueProduct; stock: number; size: string; color: string; key: string };

export function budgetAmount(input: string) {
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(input)) return 0;
  const [whole, fraction = ""] = input.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export async function buildBudgetPlans(filters: {
  maximum: number; minimum: number; audience: CatalogueProduct["collection"] | ""; size: string; style: string;
  occasion: string; season: string; categoryIds?: string[]; keep: string[]; exclude: string;
}) {
  await connectDatabase();
  const [rows, bundles] = await Promise.all([
    Product.find({
      status: "active",
      ...(filters.audience ? { audience: { $in: [filters.audience, "Unisex" as const] } } : {}),
      ...(filters.categoryIds ? { categoryId: { $in: filters.categoryIds } } : {}),
      ...Object.fromEntries((["style", "occasion", "season"] as const).filter((key) => filters[key])
        .map((key) => ["attributes." + key, new RegExp("^" + filters[key].replace(/[.*+?^{}()|[\]\\$]/g, "\\$&") + "$", "i")])),
      variants: { $elemMatch: { archived: false, stock: { $gt: 0 } } },
    }).sort({ _id: 1 }).lean(),
    liveBundles(),
  ]);
  const entries: Entry[] = [];
  for (const row of rows) {
    const product = serializeProduct(row);
    const eligible = product.variants.filter((variant) => !variant.archived && variant.stock > 0
      && (!filters.size || variant.size.toLowerCase() === filters.size.toLowerCase()));
    const explicitlyKept = eligible.filter(({ sku }) => filters.keep.includes(product.id + ":" + sku));
    for (const variant of [...new Map([...explicitlyKept, ...eligible.slice(0, 1)].map((value) => [value.sku, value])).values()]) {
      entries.push({ productId: product.id, quantity: 1, price: product.salePrice ?? product.price,
        categoryId: product.categoryId, product, ...variant, key: product.id + ":" + variant.sku });
    }
  }
  entries.sort((a, b) => a.price - b.price || a.key.localeCompare(b.key));
  const byKey = new Map(entries.map((entry) => [entry.key, entry]));
  const plans = new Map<string, { entries: Entry[]; pricing: ReturnType<typeof priceBasket> }>();
  function suggest(selection: Entry[]) {
    const quantity = new Map<string, number>();
    for (const item of selection) {
      const count = (quantity.get(item.key) ?? 0) + 1;
      if (count > item.stock) return;
      quantity.set(item.key, count);
    }
    const sorted = [...selection].sort((a, b) => a.key.localeCompare(b.key));
    const key = sorted.map(({ key }) => key).join(",");
    if (plans.has(key)) return;
    const pricing = priceBasket(sorted, bundles);
    if (pricing.total >= filters.minimum && pricing.total <= filters.maximum) plans.set(key, { entries: sorted, pricing });
  }
  if (filters.keep.length) {
    const fixed = filters.keep.map((key) => byKey.get(key));
    if (fixed.some((entry) => !entry)) return [];
    for (const entry of entries) if (entry.key !== filters.exclude) suggest([...(fixed as Entry[]), entry]);
  } else {
    for (const entry of entries) suggest([entry]);
    const candidates = entries.filter(({ price }) => price <= filters.maximum);
    const options = [...new Set([...candidates.slice(0, 30), ...candidates.slice(-12)])];
    for (let a = 0; a < options.length; a++) {
      for (let b = a; b < options.length; b++) {
        suggest([options[a], options[b]]);
        if (options[a].price + options[b].price > filters.maximum && bundles.length === 0) break;
        for (let c = b; c < options.length; c++) suggest([options[a], options[b], options[c]]);
      }
    }
    for (const bundle of bundles) {
      const optionsForBundle = (productId?: string) => entries.filter((entry) => productId
        ? entry.productId === productId : bundle.eligibleProducts.includes(entry.productId) || bundle.eligibleCategories.includes(entry.categoryId));
      const pick = (eligible: Entry[], quantity: number) => eligible.flatMap((item) =>
        Array.from({ length: Math.min(quantity, item.stock) }, () => item)).slice(0, quantity);
      const bundleEntries = bundle.recipe.length
        ? bundle.recipe.flatMap((item) => pick(optionsForBundle(item.productId), item.quantity))
        : pick(optionsForBundle(), bundle.quantity);
      if (bundleEntries.length === bundle.quantity) suggest(bundleEntries);
    }
  }
  return [...plans.values()].sort((a, b) => Number(Boolean(b.pricing.discount)) - Number(Boolean(a.pricing.discount))
    || b.entries.length - a.entries.length || b.pricing.total - a.pricing.total).slice(0, 8);
}
