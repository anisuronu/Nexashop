import Link from "next/link";
import { notFound } from "next/navigation";
import { money } from "../../../lib/catalogue";
import { listCategories } from "../../../lib/server/catalogue/queries";
import { reportCategoryIds, salesFilters, salesReport } from "../../../lib/server/discovery/sales";
import { requireUser } from "../../../lib/server/session";
import { buttonClass, fieldClass, secondaryClass } from "../../components/form-styles";
import { AdminShell } from "../admin-shell";

export default async function ReportsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if ((await requireUser("/admin")).role !== "admin") notFound();
  const filters = salesFilters(await searchParams);
  const categories = await listCategories();
  const { rows, totals } = await salesReport(filters, reportCategoryIds(filters.category, categories));
  const query = new URLSearchParams({
    from: filters.from, to: filters.to, category: filters.category, limit: String(filters.limit),
  });

  return (
    <AdminShell section="Sales reports">
      <h1 className="font-serif text-4xl">Sales reports</h1>
      <p className="mt-3 text-[#d3d7c7]">Delivered orders minus returned units. Revenue uses the purchase price and excludes delivery fees.</p>
      <form method="get" action="/admin/reports" className="my-6 grid gap-4 rounded-2xl border border-white/15 p-5 sm:grid-cols-2 xl:grid-cols-4">
        <label className="text-sm font-semibold">From<input type="date" name="from" className={fieldClass} defaultValue={filters.from} /></label>
        <label className="text-sm font-semibold">To<input type="date" name="to" className={fieldClass} defaultValue={filters.to} /></label>
        <label className="text-sm font-semibold">Category
          <select name="category" className={fieldClass} defaultValue={filters.category}>
            <option value="">All categories</option>
            {categories.map(({ id, name, slug }) => <option value={slug} key={id}>{name}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">Products shown
          <select name="limit" className={fieldClass} defaultValue={filters.limit}>
            {[10, 20, 50].map((limit) => <option key={limit} value={limit}>Top {limit}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button className={buttonClass}>Apply filters</button>
          {!filters.invalid && <Link href={"/api/v1/admin/sales.csv?" + query} download prefetch={false} className={secondaryClass}>Export CSV</Link>}
        </div>
      </form>
      {filters.invalid ? <p role="alert" className="text-[#ffc3ae]">End date must be on or after the start date.</p> : (
        <>
          <dl className="mb-6 grid gap-3 sm:grid-cols-3">
            {[
              ["Net units sold", totals.units.toLocaleString("en-BD")],
              ["Net merchandise sales", money(totals.revenue)],
              ["Products sold", totals.products.toLocaleString("en-BD")],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-white/15 bg-[#222c1e] p-5">
                <dt className="text-sm text-[#d3d7c7]">{label}</dt>
                <dd className="mt-2 text-2xl font-semibold text-[#e1ed9d]">{value}</dd>
              </div>
            ))}
          </dl>
          {rows.length === 0 ? <p className="text-[#d3d7c7]">No eligible sales for this period.</p> : (
            <div className="overflow-x-auto rounded-2xl border border-white/15">
              <table className="w-full min-w-[35rem] text-left text-sm">
                <thead className="bg-[#313d29]"><tr>
                  {["Rank", "Product", "Net units", "Net sales", "Available stock"].map((label) => <th scope="col" key={label} className="p-4">{label}</th>)}
                </tr></thead>
                <tbody>
                  {rows.map(({ _id, name, code, units, revenue, stock }, index) => (
                    <tr key={String(_id)} className="border-t border-white/15">
                      <td className="p-4">{index + 1}</td>
                      <td className="p-4">
                        {name}
                        {code && <span className="block text-xs text-[#d3d7c7]">{code}</span>}
                      </td>
                      <td className="p-4">{units}</td>
                      <td className="p-4">{money(revenue)}</td>
                      <td className="p-4">{stock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </AdminShell>
  );
}
