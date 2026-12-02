import type { Metadata } from "next";
import Link from "next/link";
import { money } from "../../lib/catalogue";
import { listCategories, listProducts, pageNumber } from "../../lib/server/catalogue/queries";
import { Pagination } from "../components/pagination";
import { SiteHeader } from "../components/site-header";
import { ProductPhoto } from "./product-image";

export const metadata: Metadata = { title: "Shop fashion · Nexashop" };

export default async function ProductsPage({ searchParams }: {
  searchParams: Promise<{ category?: string; page?: string }>;
}) {
  const query = await searchParams;
  const categories = await listCategories();
  const selected = categories.find((category) => category.slug === query.category);
  const ids = categories.filter(({ id, parentId }) => !selected || id === selected.id || parentId === selected.id).map(({ id }) => id);
  const page = pageNumber(query.page);
  const { products, hasNext } = await listProducts(page, ids);
  const topLevel = categories.filter(({ parentId }) => !parentId);
  const parentId = selected?.parentId ?? selected?.id;
  const subcategories = categories.filter((category) => parentId && category.parentId === parentId);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10 sm:py-14">
        <h1 className="font-serif text-5xl">{selected?.name ?? "Shop fashion"}</h1>
        {topLevel.length > 0 && (
          <nav aria-label="Categories" className="mt-6 flex flex-wrap gap-2">
            <CategoryLink active={!selected} label="All products" />
            {topLevel.map(({ id, name, slug }) => <CategoryLink key={id} active={id === parentId} label={name} slug={slug} />)}
          </nav>
        )}
        {subcategories.length > 0 && (
          <nav aria-label="Subcategories" className="mt-3 flex flex-wrap gap-2">
            {subcategories.map(({ id, name, slug }) => <CategoryLink key={id} active={id === selected?.id} label={name} slug={slug} />)}
          </nav>
        )}
        {products.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-white/15 p-6 text-[#d3d7c7]">No products are available here yet.</p>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <li key={product.id} className="min-w-0">
                <Link href={"/products/" + encodeURIComponent(product.slug)} className="group block rounded-2xl">
                  <ProductPhoto id={product.imageIds[0]} name={product.name} />
                  <h2 className="mt-3 break-words font-semibold group-hover:underline">{product.name}</h2>
                  <div className="mt-1 flex flex-wrap gap-x-2 text-sm">
                    <span>{money(product.salePrice ?? product.price)}</span>
                    {product.salePrice !== null && <s className="text-[#d3d7c7]">{money(product.price)}</s>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} hasNext={hasNext} path={selected ? "/products?category=" + encodeURIComponent(selected.slug) : "/products"} />
      </main>
    </>
  );
}

function CategoryLink({ label, slug, active }: { label: string; slug?: string; active: boolean }) {
  return (
    <Link href={slug ? "/products?category=" + encodeURIComponent(slug) : "/products"}
      aria-current={active ? "true" : undefined}
      className={active ? "rounded-full bg-[#e1ed9d] px-4 py-2 font-semibold text-[#20271c]" : "rounded-full border border-white/25 px-4 py-2 hover:bg-white/10"}>
      {label}
    </Link>
  );
}
