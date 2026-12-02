import Link from "next/link";
import { notFound } from "next/navigation";
import { findAdminProduct, listCategories } from "../../../../lib/server/catalogue/queries";
import { requireUser } from "../../../../lib/server/session";
import { AdminShell } from "../../admin-shell";
import { ProductEditor } from "../product-editor";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  if ((await requireUser("/admin")).role !== "admin") notFound();
  const { id } = await params;
  const [product, categories] = await Promise.all([findAdminProduct(id), listCategories()]);
  if (!product) notFound();

  return (
    <AdminShell section="Products">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="break-words font-serif text-4xl">Edit {product.name}</h1>
        <Link href={"/admin/inventory?product=" + product.id} className="font-semibold text-[#e1ed9d] underline">Manage stock</Link>
      </div>
      <ProductEditor product={product} categories={categories} />
    </AdminShell>
  );
}
