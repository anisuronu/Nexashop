import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { money } from "../../lib/catalogue";
import { bundleCatalogue } from "../../lib/server/promotions/planner";
import { liveBundles } from "../../lib/server/promotions/queries";
import { SiteHeader } from "../components/site-header";
import { BundlePicker } from "./bundle-picker";

export const metadata: Metadata = {
  title: "Bundle offers · Nexashop",
  alternates: { canonical: "/offers" },
};

export default async function OffersPage() {
  await connection();
  const rules = await liveBundles();
  const displays = await Promise.all(rules.map(async (rule) => ({ rule, catalogue: await bundleCatalogue(rule) })));
  return (
    <><SiteHeader /><main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="font-serif text-5xl">Bundle offers</h1>
      <p className="mt-3 text-[#d3d7c7]">Choose variants for a bundle. Your cart applies the highest eligible savings.</p>
      {displays.length === 0 && <p className="mt-7">No bundles are available right now.</p>}
      <div className="mt-7 grid gap-5">
        {displays.map(({ rule, catalogue }) => (
          <section key={rule.id} className="rounded-2xl border border-white/15 bg-[#222c1e] p-5">
            <h2 className="font-serif text-3xl">{rule.name}</h2>
            <p className="mt-2 text-[#d3d7c7]">{rule.description}</p>
            <p className="my-4 font-semibold">{rule.quantity} items · {rule.kind === "percent" ? rule.value + "% off" : rule.kind === "fixed" ? money(rule.value) + " bundle price" : rule.value + " cheapest free"}</p>
            <BundlePicker rule={rule} products={catalogue} />
          </section>
        ))}
      </div>
      <Link href="/cart" className="mt-6 inline-block font-semibold text-[#e1ed9d] underline">View cart</Link>
    </main></>
  );
}
