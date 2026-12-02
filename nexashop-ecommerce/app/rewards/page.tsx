import Link from "next/link";
import { orderDate } from "../../lib/orders";
import { referralBonus } from "../../lib/rewards";
import { walletView } from "../../lib/server/rewards/service";
import { requireUser } from "../../lib/server/session";
import { ActionForm } from "../components/action-form";
import { fieldClass } from "../components/form-styles";
import { SiteHeader } from "../components/site-header";
import { changeReferral } from "./actions";

export default async function RewardsPage() {
  const user = await requireUser("/rewards");
  const { wallet, ledger, hasOrder } = await walletView(user.id);
  const balance = wallet?.balance ?? 0;

  return (
    <><SiteHeader /><main className="mx-auto max-w-5xl px-6 py-10 sm:px-10">
      <Link href="/account" className="text-sm font-semibold text-[#e1ed9d] underline">My account</Link>
      <h1 className="mt-4 font-serif text-5xl">Rewards</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-white/15 bg-[#222c1e] p-5">
          <h2 className="text-lg font-semibold">Point balance</h2>
          <p className="mt-2 text-4xl font-semibold text-[#e1ed9d]">{balance.toLocaleString("en-BD")}</p>
          <p className="mt-3 text-sm text-[#d3d7c7]">Earn 1 point per ৳100 paid for retained merchandise. Use 1 point as ৳1 towards up to half your merchandise total.</p>
          {balance < 0 && <p className="mt-3 text-sm text-[#ffc3ae]">Future earned points will offset your negative balance.</p>}
        </section>
        <section className="rounded-2xl border border-white/15 p-5">
          <h2 className="text-lg font-semibold">Invite a friend</h2>
          <p className="mt-3 mb-4 text-sm text-[#d3d7c7]">You each earn {referralBonus} points when their first eligible order is delivered.</p>
          {wallet?.referralCode ? (
            <label className="text-sm">Share this code<input className={fieldClass + " font-mono"} value={wallet.referralCode} readOnly /></label>
          ) : (
            <ActionForm action={changeReferral} label="Create referral code" secondary>
              <input type="hidden" name="operation" value="enable" />
            </ActionForm>
          )}
        </section>
      </div>
      {!hasOrder && !wallet?.referredBy && (
        <section className="mt-5 rounded-2xl border border-white/15 p-5">
          <h2 className="mb-4 text-lg font-semibold">Have a referral code?</h2>
          <ActionForm action={changeReferral} label="Link referral code" secondary>
            <input type="hidden" name="operation" value="claim" />
            <label className="max-w-sm">Referral code<input className={fieldClass} name="code" required maxLength={12} /></label>
          </ActionForm>
        </section>
      )}
      {wallet?.referredBy && <p className="mt-5 text-sm text-[#e1ed9d]">{wallet.referralAwardOrder ? "Your referral delivery was recorded. See point history for rewards and adjustments." : "Referral code linked. Rewards follow an eligible delivery."}</p>}
      <section className="mt-8" aria-labelledby="point-history">
        <h2 id="point-history" className="mb-4 text-2xl font-semibold">Point history</h2>
        {ledger.length ? (
          <ul className="grid gap-3">
            {ledger.map((item) => <li key={String(item._id)} className="flex flex-wrap justify-between gap-3 rounded-xl border border-white/15 p-4">
              <div><p>{item.reason}</p><p className="text-sm text-[#d3d7c7]">{orderDate(item.createdAt)}{!item.reason.startsWith("Referral reward") && " · " + item.orderId}</p></div>
              <span className="font-semibold">{item.points > 0 ? "+" : ""}{item.points}</span>
            </li>)}
          </ul>
        ) : <p className="text-[#d3d7c7]">Point activity will appear here.</p>}
      </section>
    </main></>
  );
}
