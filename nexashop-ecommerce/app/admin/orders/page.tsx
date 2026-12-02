import Link from "next/link";
import { notFound } from "next/navigation";
import { fulfilmentLabels, fulfilmentStatuses } from "../../../lib/orders";
import { pageNumber } from "../../../lib/server/catalogue/queries";
import { listOrders, statusFilter } from "../../../lib/server/orders/queries";
import { requireUser } from "../../../lib/server/session";
import { buttonClass, fieldClass } from "../../components/form-styles";
import { OrderList } from "../../components/order-list";
import { Pagination } from "../../components/pagination";
import { AdminShell } from "../admin-shell";

export default async function AdminOrdersPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if ((await requireUser("/admin")).role !== "admin") notFound();
  const query = await searchParams;
  const status = statusFilter(query.status);
  const pendingReturns = query.returns === "1";
  const page = pageNumber(query.page);
  const { orders, hasNext } = await listOrders(page, { ...(status ? { status } : {}), pendingReturns });
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (pendingReturns) params.set("returns", "1");
  const path = "/admin/orders" + (params.size > 0 ? "?" + params : "");

  return (
    <AdminShell section="Orders">
      <h1 className="font-serif text-4xl">Orders</h1>
      <form action="/admin/orders" method="get" className="my-6 flex flex-wrap items-end gap-4 rounded-2xl border border-white/15 p-5">
        <label className="text-sm font-semibold">Order status
          <select name="status" className={fieldClass} defaultValue={status ?? ""}>
            <option value="">All statuses</option>
            {fulfilmentStatuses.map((value) => <option value={value} key={value}>{fulfilmentLabels[value]}</option>)}
          </select>
        </label>
        <label className="inline-flex items-center gap-2 py-3 text-sm">
          <input name="returns" type="checkbox" value="1" defaultChecked={pendingReturns} /> Awaiting return review
        </label>
        <button className={buttonClass}>Apply filters</button>
        {(status || pendingReturns) && <Link href="/admin/orders" className="py-3 text-sm text-[#e1ed9d] underline">Clear filters</Link>}
      </form>
      <OrderList orders={orders} admin />
      <Pagination page={page} hasNext={hasNext} path={path} />
    </AdminShell>
  );
}
