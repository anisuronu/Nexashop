"use client";

import { useState } from "react";
import { money } from "../../lib/catalogue";
import { pointValue } from "../../lib/rewards";
import { shippingLabels, shippingZones, type ShippingZone } from "../../lib/orders";
import { ActionForm } from "../components/action-form";
import { fieldClass } from "../components/form-styles";
import { submitOrder } from "../order-actions";

export function CheckoutForm({ name, signature, requestKey, rates, subtotal, total, promotion, maxPoints }: {
  name: string;
  signature: string;
  requestKey: string;
  rates: Record<ShippingZone, number>;
  subtotal: number;
  total: number;
  promotion?: string;
  maxPoints: number;
}) {
  const [zone, setZone] = useState<ShippingZone>("dhaka");
  const [points, setPoints] = useState("0");
  const pointDiscount = (/^\d+$/.test(points) ? Math.min(Number(points), maxPoints) : 0) * pointValue;

  return (
    <ActionForm action={submitOrder} label="Place COD order">
      <input type="hidden" name="signature" value={signature} />
      <input type="hidden" name="requestKey" value={requestKey} />
      <h2 className="text-xl font-semibold">Delivery details</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Recipient name<input required name="name" autoComplete="name" defaultValue={name} maxLength={100} className={fieldClass} /></label>
        <label>Mobile number<input required name="phone" type="tel" autoComplete="tel" maxLength={24} className={fieldClass} /></label>
        <label>District
          <input required name="district" autoComplete="address-level2" maxLength={100} className={fieldClass} />
        </label>
        <label>Delivery area
          <select name="zone" value={zone} onChange={(event) => setZone(event.target.value as ShippingZone)} className={fieldClass}>
            {shippingZones.map((value) => <option key={value} value={value}>{shippingLabels[value]} · {money(rates[value])}</option>)}
          </select>
        </label>
      </div>
      <label>Full delivery address
        <textarea required name="address" autoComplete="street-address" rows={3} minLength={8} maxLength={300} className={fieldClass} />
      </label>
      {maxPoints > 0 && <label>Reward points
        <input name="points" type="number" required min={0} max={maxPoints} step={1} value={points} className={fieldClass}
          onChange={(event) => setPoints(event.target.value)} />
        <span className="mt-2 block text-sm text-[#d3d7c7]">You can use up to {maxPoints} points on this order.</span>
      </label>}
      <div className="rounded-xl border border-white/15 p-4">
        <h2 className="font-semibold">Cash on delivery</h2>
        <p className="mt-1 text-sm text-[#d3d7c7]">Pay the courier when your order arrives.</p>
        <dl aria-live="polite" className="mt-4 grid gap-2">
          <div className="flex justify-between gap-3"><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
          {promotion && <div className="flex justify-between gap-3"><dt>{promotion}</dt><dd>−{money(subtotal - total)}</dd></div>}
          {pointDiscount > 0 && <div className="flex justify-between gap-3"><dt>Reward points</dt><dd>−{money(pointDiscount)}</dd></div>}
          <div className="flex justify-between gap-3"><dt>Delivery</dt><dd>{money(rates[zone])}</dd></div>
          <div className="flex justify-between gap-3 border-t border-white/15 pt-3 font-semibold text-[#e1ed9d]">
            <dt>Total due on delivery</dt><dd>{money(total - pointDiscount + rates[zone])}</dd>
          </div>
        </dl>
      </div>
    </ActionForm>
  );
}
