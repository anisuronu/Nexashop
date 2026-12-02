import { notFound } from "next/navigation";
import { dayField } from "../../../lib/discovery";
import { listCategories } from "../../../lib/server/catalogue/queries";
import { connectDatabase } from "../../../lib/server/database";
import { codesForProducts } from "../../../lib/server/discovery/configuration";
import { Bundle, Coupon } from "../../../lib/server/promotions/models";
import { requireUser } from "../../../lib/server/session";
import { ActionForm } from "../../components/action-form";
import { fieldClass } from "../../components/form-styles";
import { updatePromotion } from "../../promotion-actions";
import { AdminShell } from "../admin-shell";

const decimal = (value?: number) => ((value ?? 0) / 100).toFixed(2);

export default async function PromotionsPage() {
  if ((await requireUser("/admin")).role !== "admin") notFound();
  await connectDatabase();
  const [coupons, bundles, categories] = await Promise.all([Coupon.find().sort({ code: 1 }).lean(), Bundle.find().sort({ name: 1 }).lean(), listCategories()]);
  const codes = await codesForProducts(bundles.flatMap((bundle) => [...bundle.productIds, ...bundle.recipe.map(({ productId }) => productId)]));
  return (
    <AdminShell section="Promotions">
      <h1 className="mb-6 font-serif text-4xl">Promotions</h1>
      <p className="mb-6 text-[#d3d7c7]">The highest eligible discount applies to the basket. Coupons and bundles do not stack.</p>
      <div className="grid gap-5">
        {[null, ...coupons].map((coupon) => (
          <details key={coupon ? String(coupon._id) : "new-coupon"} className="rounded-2xl border border-white/15 p-5">
            <summary className="cursor-pointer font-semibold">{coupon ? coupon.code + " · " + coupon.used + " used" : "Add coupon"}</summary>
            <div className="mt-5">
              <ActionForm action={updatePromotion} label="Save coupon">
                <input name="type" type="hidden" value="coupon" />
                <input name="id" type="hidden" value={coupon ? String(coupon._id) : ""} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field name="code" label="Coupon code" value={coupon?.code} />
                  <Kind kind={coupon?.kind} />
                  <Field name="value" label="Discount amount in BDT or percent" value={coupon?.kind === "percent" ? coupon.value : decimal(coupon?.value)} />
                  <Field name="minimum" label="Minimum subtotal (BDT)" value={decimal(coupon?.minimum)} />
                  <Field name="limit" label="Total uses (optional)" value={coupon?.limit ?? ""} optional />
                </div>
                <Schedule value={coupon} />
              </ActionForm>
            </div>
          </details>
        ))}
        {[null, ...bundles].map((bundle) => (
          <details key={bundle ? String(bundle._id) : "new-bundle"} className="rounded-2xl border border-white/15 p-5">
            <summary className="cursor-pointer font-semibold">{bundle?.name ?? "Add bundle"}</summary>
            <div className="mt-5">
              <ActionForm action={updatePromotion} label="Save bundle">
                <input name="type" type="hidden" value="bundle" />
                <input name="id" type="hidden" value={bundle ? String(bundle._id) : ""} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field name="name" label="Name" value={bundle?.name} />
                  <Field name="description" label="Description" value={bundle?.description} />
                  <label>Bundle type<select name="mode" className={fieldClass} defaultValue={bundle?.recipe.length ? "recipe" : "mix"}>
                    <option value="mix">Mix and match</option><option value="recipe">Fixed set</option>
                  </select></label>
                  <Field name="quantity" label="Units for mix and match" value={bundle?.quantity ?? 3} />
                  <label>Category for mix and match<select name="categoryId" className={fieldClass} defaultValue={String(bundle?.categoryId ?? "")}>
                    <option value="">Choose by product codes</option>
                    {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                  </select></label>
                  <Kind kind={bundle?.kind} bundle />
                  <Field name="value" label="Bundle price (BDT), percent or free units" value={bundle?.kind === "fixed" ? decimal(bundle.value) : bundle?.value} />
                  <Field name="maxPerOrder" label="Maximum uses per order" value={bundle?.maxPerOrder ?? 1} />
                </div>
                <label>Product codes
                  <input name="products" className={fieldClass} maxLength={4000} defaultValue={bundle?.recipe.length
                    ? bundle.recipe.map(({ productId, quantity }) => codes.get(String(productId)) + ":" + quantity).join(", ")
                    : bundle?.productIds.map((id) => codes.get(String(id))).join(", ")} />
                  <span className="mt-2 block text-sm text-[#d3d7c7]">Fixed set: TEE:2, PANTS:1. Mix and match: TEE, PANTS, or choose a category.</span>
                </label>
                <Schedule value={bundle} />
              </ActionForm>
            </div>
          </details>
        ))}
      </div>
    </AdminShell>
  );
}

function Field({ name, label, value, optional }: { name: string; label: string; value?: string | number; optional?: boolean }) {
  return <label>{label}<input required={!optional} name={name} defaultValue={value} className={fieldClass} /></label>;
}

function Kind({ bundle, kind }: { bundle?: boolean; kind?: string }) {
  return <label>Discount type<select name="kind" className={fieldClass} defaultValue={kind ?? "percent"}>
    <option value="percent">Percentage off</option>
    <option value="fixed">{bundle ? "Fixed bundle price" : "Fixed amount off"}</option>
    {bundle && <option value="free">Cheapest units free</option>}
  </select></label>;
}

function Schedule({ value }: { value: { startsAt?: Date | null; endsAt?: Date | null; active: boolean } | null }) {
  return <div className="grid gap-3 sm:grid-cols-2">
    <label>Start date<input name="from" type="date" defaultValue={dayField(value?.startsAt)} className={fieldClass} /></label>
    <label>End date<input name="to" type="date" defaultValue={dayField(value?.endsAt)} className={fieldClass} /></label>
    <label className="flex gap-2"><input name="active" type="checkbox" defaultChecked={value?.active ?? true} /> Enabled</label>
  </div>;
}
