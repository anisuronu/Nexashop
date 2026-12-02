import Link from "next/link";
import { notFound } from "next/navigation";
import { findAdminProduct, getInventoryHistory } from "../../../lib/server/catalogue/queries";
import { requireUser } from "../../../lib/server/session";
import { AdminShell } from "../admin-shell";
import { changeStock } from "../catalogue-actions";
import { ActionForm } from "../../components/action-form";
import { fieldClass } from "../../components/form-styles";

const dateFormat = new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  if ((await requireUser("/admin")).role !== "admin") notFound();
  const { product: id } = await searchParams;
  const product = id ? await findAdminProduct(id) : null;
  if (id && !product) notFound();
  const movements = await getInventoryHistory(product?.id);

  return (
    <AdminShell section="Inventory">
      <h1 className="font-serif text-4xl">Inventory</h1>
      <p className="mt-3 text-[#d3d7c7]"><Link href="/admin/products" className="text-[#e1ed9d] underline">Choose a product</Link> to view or adjust variant stock.</p>
      {product && (
        <section className="mt-6 rounded-2xl border border-white/15 bg-[#222c1e] p-5 sm:p-6">
          <h2 className="mb-5 break-words text-xl font-semibold">{product.name}</h2>
          <ActionForm action={changeStock} label="Record stock change">
            <input name="productId" value={product.id} type="hidden" />
            <label>Variant
              <select required name="sku" className={fieldClass}>
                <option value="">Choose variant</option>
                {product.variants.map(({ sku, size, color, stock, archived }) => (
                  <option key={sku} value={sku}>{sku} · {size} / {color} · {stock} in stock{archived ? " (archived)" : ""}</option>
                ))}
              </select>
            </label>
            <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
              <label>Quantity change<input required type="number" step={1} name="delta" placeholder="e.g. 5 or -2" className={fieldClass} /></label>
              <label>Reason<input required minLength={3} maxLength={200} name="reason" className={fieldClass} /></label>
            </div>
          </ActionForm>
        </section>
      )}
      <h2 className="mt-8 mb-4 text-xl font-semibold">Recent stock movements</h2>
      {movements.length === 0 ? (
        <p className="text-[#d3d7c7]">No stock changes have been recorded.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-white/15">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="bg-[#313d29]"><tr>
              {["Date", "SKU", "Change", "Stock after", "Reason"].map((label) => <th scope="col" key={label} className="px-4 py-3">{label}</th>)}
            </tr></thead>
            <tbody>
              {movements.map(({ _id, productId, createdAt, sku, delta, stockAfter, reason }) => (
                <tr key={String(_id)} className="border-t border-white/15">
                  <td className="whitespace-nowrap px-4 py-3">{dateFormat.format(createdAt)}</td>
                  <td className="px-4 py-3"><Link href={"/admin/inventory?product=" + productId} className="text-[#e1ed9d] underline">{sku}</Link></td>
                  <td className="px-4 py-3">{delta > 0 ? "+" : ""}{delta}</td>
                  <td className="px-4 py-3">{stockAfter}</td>
                  <td className="min-w-40 px-4 py-3">{reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
