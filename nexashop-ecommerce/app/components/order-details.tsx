import { money } from "../../lib/catalogue";
import { pointValue } from "../../lib/rewards";
import { fulfilmentLabels, orderDate, paymentLabel, shippingLabels } from "../../lib/orders";
import type { OrderDetailsData } from "../../lib/server/orders/queries";

export function OrderDetails({ order }: { order: OrderDetailsData }) {
  return (
    <div className="grid gap-5">
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#d3d7c7]">
        <span>Placed {orderDate(order.createdAt)}</span>
        <span className="font-semibold text-[#e1ed9d]">{fulfilmentLabels[order.status]}</span>
      </p>
      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-white/15 bg-[#222c1e] p-5">
          <h2 className="text-lg font-semibold">Delivery details</h2>
          <address className="mt-3 break-words text-[#d3d7c7] not-italic">
            <p>{order.delivery.name}</p>
            <p>{order.delivery.phone}</p>
            <p className="mt-2 whitespace-pre-line">{order.delivery.address}</p>
            <p>{order.delivery.district} · {shippingLabels[order.delivery.zone]}</p>
          </address>
        </section>
        <section className="rounded-2xl border border-white/15 bg-[#222c1e] p-5">
          <h2 className="text-lg font-semibold">Payment</h2>
          <p className="mt-2 text-sm text-[#d3d7c7]">Cash on delivery · {paymentLabel(order.payment.status, order.total)}</p>
          <dl className="mt-3 grid gap-2 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
            {order.promotion && <div className="flex justify-between"><dt>{order.promotion.name}</dt><dd>−{money(order.promotion.amount)}</dd></div>}
            {order.rewards && order.rewards.spent > 0 && <div className="flex justify-between"><dt>Reward points</dt><dd>−{money(order.rewards.spent * pointValue)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery fee</dt><dd>{money(order.shippingFee)}</dd></div>
            <div className="flex justify-between border-t border-white/15 pt-2 font-semibold"><dt>Order total</dt><dd>{money(order.total)}</dd></div>
            {order.payment.refundedAmount > 0 && (
              <div className="flex justify-between"><dt>Cash refunded</dt><dd>{money(order.payment.refundedAmount)}</dd></div>
            )}
          </dl>
          {order.rewards && (order.rewards.earned > 0 || order.rewards.restored > 0) && (
            <p className="mt-3 text-sm text-[#d3d7c7]">Points earned {order.rewards.earned} · Points restored {order.rewards.restored}</p>
          )}
        </section>
      </div>
      <section className="rounded-2xl border border-white/15 p-5">
        <h2 className="text-lg font-semibold">Order items</h2>
        <ul className="mt-2 divide-y divide-white/15">
          {order.items.map((item) => (
            <li key={item.sku} className="flex flex-wrap justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="break-words font-semibold">{item.name}</p>
                <p className="break-words text-sm text-[#d3d7c7]">{item.size} · {item.color} · {item.sku}</p>
                {item.returnedQuantity > 0 && <p className="text-sm text-[#d3d7c7]">Returned quantity {item.returnedQuantity}</p>}
              </div>
              <p>Qty {item.quantity} · {money(item.netPrice ?? item.unitPrice * item.quantity)}</p>
            </li>
          ))}
        </ul>
      </section>
      {order.returns.length > 0 && (
        <section className="rounded-2xl border border-white/15 p-5">
          <h2 className="text-lg font-semibold">Return requests</h2>
          <ul className="mt-2 divide-y divide-white/15">
            {order.returns.map((request) => (
              <li key={request.requestId} className="break-words py-3">
                <p className="font-semibold">{request.sku} · Qty {request.quantity} · <span className="capitalize">{request.status}</span></p>
                <p className="text-sm text-[#d3d7c7]">{request.reason}</p>
                {request.refund > 0 && <p className="text-sm text-[#e1ed9d]">Cash refunded {money(request.refund)}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="rounded-2xl border border-white/15 p-5">
        <h2 className="text-lg font-semibold">Tracking history</h2>
        <ol className="mt-2 divide-y divide-white/15">
          {order.events.map((event, index) => (
            <li key={index} className="flex flex-wrap justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-semibold">{event.label}</p>
                {event.detail && <p className="break-words text-sm text-[#d3d7c7]">{event.detail}</p>}
              </div>
              <time dateTime={event.at.toISOString()} className="text-sm text-[#d3d7c7]">{orderDate(event.at)}</time>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
