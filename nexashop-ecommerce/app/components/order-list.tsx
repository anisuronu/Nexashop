import Link from "next/link";
import { money } from "../../lib/catalogue";
import { fulfilmentLabels, orderDate, paymentLabel } from "../../lib/orders";
import type { OrderSummaryRows } from "../../lib/server/orders/queries";

export function OrderList({ orders, admin = false }: { orders: OrderSummaryRows; admin?: boolean }) {
  if (orders.length === 0) {
    return <p className="rounded-2xl border border-white/15 p-5 text-[#d3d7c7]">No orders to show.</p>;
  }

  return (
    <ul className="grid gap-3">
      {orders.map((order) => (
        <li key={String(order._id)}>
          <Link href={(admin ? "/admin/orders/" : "/orders/") + order._id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#222c1e] p-5 hover:border-[#e1ed9d]/60">
            <div>
              <p className="font-semibold text-[#e1ed9d]">{order.orderNumber}</p>
              <p className="mt-1 text-sm text-[#d3d7c7]">{orderDate(order.createdAt)}</p>
            </div>
            <div>
              <p className="font-semibold">{fulfilmentLabels[order.status]} · {money(order.total)}</p>
              <p className="mt-1 text-sm text-[#d3d7c7]">
                {paymentLabel(order.payment.status, order.total)}
                {order.returns?.some(({ status }) => status === "requested") && " · Return awaiting review"}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
