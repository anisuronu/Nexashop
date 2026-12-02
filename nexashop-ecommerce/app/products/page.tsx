import type { Metadata } from "next";
import { browseProducts, catalogueOptions, listCategories, pageNumber } from "../../lib/server/catalogue/queries";
import { catalogueFilters, shopPath } from "../../lib/storefront-filters";
import { Pagination } from "../components/pagination";
import { SiteHeader } from "../components/site-header";
import { CatalogueFilterForm } from "./catalogue-filter-form";
import { ProductGrid } from "./product-grid";

export const metadata: Metadata = {
  title: "Shop fashion · Nexashop",
  alternates: { canonical: "/products" },
};

export default async function ProductsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const filters = catalogueFilters(query);
  const [categories, options] = await Promise.all([listCategories(), catalogueOptions()]);
  const selected = categories.find((category) => category.slug === filters.category);
  const ids = filters.category
    ? categories.filter(({ id, parentId }) => selected && (id === selected.id || parentId === selected.id)).map(({ id }) => id)
    : undefined;
  const page = pageNumber(query.page);
  const { products, hasNext } = await browseProducts(page, filters, ids);
  const path = shopPath(filters);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10 sm:py-14">
        <h1 className="font-serif text-5xl">{selected?.name ?? "Shop fashion"}</h1>
        <CatalogueFilterForm key={path} filters={filters} categories={categories} {...options} />
        {filters.q && <h2 className="mt-7 break-words text-xl">Results for “{filters.q}”</h2>}
        <div className="mt-6">
          {products.length === 0
            ? <p className="rounded-2xl border border-white/15 p-6 text-[#d3d7c7]">No products match this selection.</p>
            : <ProductGrid products={products} />}
        </div>
        <Pagination page={page} hasNext={hasNext} path={path} />
      </main>
    </>
  );
}
