import { hasStock, type CatalogueProduct } from "../../catalogue";
import { matchingOutfit } from "../discovery/catalogue";
import { relatedPurchases } from "../discovery/sales";

export async function cartSuggestions(products: CatalogueProduct[]) {
  const current = new Map(products.map((product) => [product.id, product]));
  const options = await Promise.all([...current.values()].slice(0, 2).map(async (product) => {
    const [match, related] = await Promise.all([matchingOutfit(product), relatedPurchases(product.id)]);
    return [...(match?.products ?? []), ...related.frequently, ...related.also];
  }));
  const unique = new Map<string, CatalogueProduct>();
  for (const item of options.flat()) {
    if (hasStock(item) && !current.has(item.id) && !unique.has(item.id)) unique.set(item.id, item);
  }
  return [...unique.values()].slice(0, 4);
}
