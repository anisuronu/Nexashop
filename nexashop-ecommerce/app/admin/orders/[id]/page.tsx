import Link from "next/link";
import { notFound } from "next/navigation";
import { money } from "../../../../lib/catalogue";
import { allocatedRefund } from "../../../../lib/promotions";
import { canCancel, fulfilmentLabels, fulfilmentSteps } from "../../../../lib/orders";
import { findOrder } from "../../../../lib/server/orders/queries";
import { requireUser } from "../../../../lib/server/session";
import { ActionForm } from "../../../components/action-form";
import { CancellationForm } from "../../../components/cancellation-form";
import { OrderDetails } from "../../../components/order-details";
import { resolveReturnRequest, updateOrderStatus } from "../../../order-actions";
import { AdminShell } from "../../admin-shell";

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  if ((await requireUser("/admin")).role !== "admin") notFound();
  const { id } = await params;
  const order = await findOrder(id);
  if (!order) notFound();
  const next = fulfilmentSteps[order.status];
  const pendingReturns = order.returns.filter(({ status }) => status === "requested");

  return (
    <AdminShell section="Orders">
      <Link href="/admin/orders" className="font-semibold text-[#e1ed9d] underline">All orders</Link>
      <h1 className="mt-4 break-words font-serif text-4xl">{order.orderNumber}</h1>
      <div className="mt-5 grid gap-5">
        {next && (
          <section className="rounded-2xl border border-white/15 bg-[#222c1e] p-5">
            <h2 className="mb-4 text-lg font-semibold">Fulfilment</h2>
            <ActionForm action={updateOrderStatus} label={"Mark " + fulfilmentLabels[next].toLowerCase()}>
              <input name="orderId" type="hidden" value={id} />
              <input name="status" type="hidden" value={next} />
              {next === "delivered" && order.total > 0 && (
                <label className="flex gap-2">
                  <input name="collectedCash" type="checkbox" required />
                  <span>Confirm the courier collected {money(order.total)}.</span>
                </label>
              )}
            </ActionForm>
          </section>
        )}
        {pendingReturns.map((request) => {
          const item = order.items.find(({ sku }) => sku === request.sku);
          const net = item ? item.netPrice ?? item.unitPrice * item.quantity : 0;
          const amount = item ? allocatedRefund(net, item.quantity, item.returnedQuantity + request.quantity)
            - allocatedRefund(net, item.quantity, item.returnedQuantity) : 0;
          return (
            <section key={request.requestId} className="rounded-2xl border border-white/15 bg-[#222c1e] p-5">
              <h2 className="text-lg font-semibold">Review return</h2>
              <p className="mt-2 break-words">{request.sku} · Qty {request.quantity}</p>
              <p className="mt-1 break-words text-sm text-[#d3d7c7]">{request.reason}</p>
              <div className="mt-4 flex flex-wrap items-end gap-5">
                <ActionForm action={resolveReturnRequest} label={amount > 0 ? "Record refund and restock" : "Confirm return and restock"}>
                  <input name="orderId" type="hidden" value={id} />
                  <input name="requestId" type="hidden" value={request.requestId} />
                  <input name="resolution" type="hidden" value="approved" />
                  <label className="flex gap-2">
                    <input name="refundedCash" type="checkbox" required />
                    <span>{amount > 0 ? "Confirm items were received and " + money(amount) + " was refunded in cash." : "Confirm the returned items were received."}</span>
                  </label>
                </ActionForm>
                <ActionForm action={resolveReturnRequest} label="Decline return" secondary>
                  <input name="orderId" type="hidden" value={id} />
                  <input name="requestId" type="hidden" value={request.requestId} />
                  <input name="resolution" type="hidden" value="rejected" />
                </ActionForm>
              </div>
            </section>
          );
        })}
        <OrderDetails order={order} />
        {canCancel(order.status, true) && <CancellationForm orderId={id} admin />}
      </div>
    </AdminShell>
  );
}
