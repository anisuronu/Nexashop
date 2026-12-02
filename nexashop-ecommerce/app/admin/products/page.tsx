import Link from "next/link";
import { notFound } from "next/navigation";
import { listCategories, listProducts, pageNumber } from "../../../lib/server/catalogue/queries";
import { requireUser } from "../../../lib/server/session";
import { money } from "../../../lib/catalogue";
import { Pagination } from "../../components/pagination";
import { AdminShell } from "../admin-shell";
import { buttonClass } from "../../components/form-styles";

export default async function AdminProductsPage({ searchParams }: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  if ((await requireUser("/admin")).role !== "admin") notFound();
  const query = await searchParams;
  const page = pageNumber(query.page);
  const [{ products, hasNext }, categories] = await Promise.all([listProducts(page), listCategories()]);
  const categoryNames = new Map(categories.map(({ id, name }) => [id, name]));

  return (
    <AdminShell section="Products">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl">Products</h1>
        <Link href="/admin/products/new" className={buttonClass}>Add product</Link>
      </div>
      {query.status === "saved" && <p role="status" className="mt-4 text-[#e1ed9d]">Product saved.</p>}
      {products.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-white/15 p-5 text-[#d3d7c7]">No products on this page.</p>
      ) : (
        <div className="mt-6 grid gap-3">
          {products.map((product) => (
            <article key={product.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#222c1e] p-5">
              <div className="min-w-0">
                <h2 className="break-words text-lg font-semibold">{product.name}</h2>
                <p className="mt-1 text-sm text-[#d3d7c7]">{categoryNames.get(product.categoryId)} · {product.code}</p>
                <p className="mt-1 text-sm capitalize">{product.status} · {money(product.salePrice ?? product.price)}</p>
              </div>
              <div className="flex flex-wrap gap-4 text-sm font-semibold text-[#e1ed9d]">
                <Link href={"/admin/products/" + product.id} className="underline">Edit</Link>
                <Link href={"/admin/inventory?product=" + product.id} className="underline">Stock</Link>
              </div>
            </article>
          ))}
        </div>
      )}
      <Pagination page={page} hasNext={hasNext} path="/admin/products" />
    </AdminShell>
  );
}
