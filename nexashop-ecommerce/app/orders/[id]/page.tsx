import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { canCancel, returnableQuantity } from "../../../lib/orders";
import { findOrder } from "../../../lib/server/orders/queries";
import { requireUser } from "../../../lib/server/session";
import { ActionForm } from "../../components/action-form";
import { CancellationForm } from "../../components/cancellation-form";
import { fieldClass } from "../../components/form-styles";
import { OrderDetails } from "../../components/order-details";
import { SiteHeader } from "../../components/site-header";
import { submitReturnRequest } from "../../order-actions";

export default async function CustomerOrderPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  const user = await requireUser("/orders");
  const { id } = await params;
  const order = await findOrder(id, user.id);
  if (!order) notFound();
  const { placed } = await searchParams;

  const returnable = order.status === "delivered"
    ? order.items.map((item) => ({ item, quantity: returnableQuantity(item, order.returns) })).filter(({ quantity }) => quantity > 0)
    : [];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-6 py-10 sm:px-10">
        <Link href="/orders" className="font-semibold text-[#e1ed9d] underline">My orders</Link>
        <h1 className="mt-4 break-words font-serif text-4xl sm:text-5xl">{order.orderNumber}</h1>
        {placed === "1" && <p role="status" className="mt-4 rounded-xl border border-[#e1ed9d]/35 p-4 text-[#e1ed9d]">Order placed. You can track it here.</p>}
        <div className="mt-5"><OrderDetails order={order} /></div>
        <div className="mt-5 grid gap-4">
          {canCancel(order.status) && <CancellationForm orderId={id} />}
          {returnable.map(({ item, quantity }) => (
            <details key={item.sku} className="rounded-2xl border border-white/15 p-5">
              <summary className="cursor-pointer font-semibold">Request a return · {item.name} ({item.size} / {item.color})</summary>
              <div className="mt-5">
                <ActionForm action={submitReturnRequest} label="Submit return request" secondary>
                  <input name="orderId" type="hidden" value={id} />
                  <input name="sku" type="hidden" value={item.sku} />
                  <input name="requestId" type="hidden" value={randomUUID()} />
                  <label>Quantity to return
                    <input required name="quantity" type="number" min={1} max={quantity} defaultValue={1} className={fieldClass + " max-w-28"} />
                  </label>
                  <label>Reason<textarea required name="reason" minLength={3} maxLength={250} rows={2} className={fieldClass} /></label>
                </ActionForm>
              </div>
            </details>
          ))}
        </div>
      </main>
    </>
  );
}
