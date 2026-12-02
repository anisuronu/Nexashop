import Link from "next/link";
import { notFound } from "next/navigation";
import { listCategories } from "../../../../lib/server/catalogue/queries";
import { requireUser } from "../../../../lib/server/session";
import { AdminShell } from "../../admin-shell";
import { ProductEditor } from "../product-editor";

export default async function NewProductPage() {
  if ((await requireUser("/admin")).role !== "admin") notFound();
  const categories = await listCategories();

  return (
    <AdminShell section="Products">
      <h1 className="mb-6 font-serif text-4xl">Add product</h1>
      {categories.length === 0 ? (
        <p className="rounded-2xl border border-white/15 p-5">Start by <Link href="/admin/categories" className="text-[#e1ed9d] underline">adding a category</Link>.</p>
      ) : <ProductEditor categories={categories} />}
    </AdminShell>
  );
}
