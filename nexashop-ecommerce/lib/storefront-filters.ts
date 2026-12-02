import { collections } from "./catalogue";

type Query = Record<string, string | string[] | undefined>;
const sortOptions = ["newest", "price-low", "price-high"] as const;

export function catalogueFilters(query: Query) {
  function text(name: string, max = 100) {
    const value = query[name];
    return typeof value === "string" ? value.trim().slice(0, max) : "";
  }

  const audience = text("collection");
  const sort = text("sort");
  return {
    category: text("category", 120),
    q: text("q", 80),
    collection: collections.find((value) => value === audience) ?? "",
    size: text("size"),
    color: text("color"),
    stock: text("stock") === "1" ? "1" : "",
    sort: sortOptions.find((value) => value === sort) ?? "newest",
  };
}

export type CatalogueFilters = ReturnType<typeof catalogueFilters>;

export function shopPath(filters: Partial<CatalogueFilters>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value && (key !== "sort" || value !== "newest")) params.set(key, value);
  }
  const query = params.toString();
  return query ? "/products?" + query : "/products";
}
