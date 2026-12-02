import type { Metadata } from "next";
import Link from "next/link";
import { collections } from "../../lib/catalogue";
import { publicCampaigns } from "../../lib/server/discovery/catalogue";
import { popularProducts, trendingProducts } from "../../lib/server/discovery/sales";
import { SiteHeader } from "../components/site-header";
import { secondaryClass } from "../components/form-styles";
import { ProductGrid } from "../products/product-grid";
import { CampaignGrid } from "./campaign-grid";

export const metadata: Metadata = {
  title: "Discover collections · Nexashop",
  alternates: { canonical: "/collections" },
};

export default async function DiscoverPage({ searchParams }: { searchParams: Promise<{ audience?: string }> }) {
  const { audience } = await searchParams;
  const collection = collections.find((item) => item === audience);
  const [campaigns, best, trending] = await Promise.all([
    publicCampaigns(),
    popularProducts(undefined, collection),
    trendingProducts(collection),
  ]);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10 sm:py-14">
        <h1 className="font-serif text-5xl">Discover</h1>
        <nav className="mt-5 flex flex-wrap gap-3" aria-label="Shopping tools">
          <Link href="/visual-search" className={secondaryClass}>Find by photo</Link>
          <Link href="/recommendations" className={secondaryClass}>For you</Link>
          <Link href="/assistant" className={secondaryClass}>Shopping assistant</Link>
          <Link href="/try-on" className={secondaryClass}>Virtual try-on</Link>
        </nav>
        <section className="mt-8" aria-labelledby="collections-title">
          <h2 id="collections-title" className="mb-4 text-2xl font-semibold">Shop collections</h2>
          {campaigns.length > 0 ? <CampaignGrid campaigns={campaigns} /> : (
            <p className="rounded-2xl border border-white/15 p-5 text-[#d3d7c7]">There are no featured collections right now.</p>
          )}
        </section>
        <section className="mt-10" aria-labelledby="bestsellers-title">
          <h2 id="bestsellers-title" className="text-2xl font-semibold">{collection ? "Popular in " + collection : "Best sellers"}</h2>
          <nav className="my-4 flex flex-wrap items-center gap-3" aria-label="Popular products by collection">
            {["All", ...collections].map((label) => {
              const selected = label === (collection ?? "All");
              return <Link href={label === "All" ? "/collections" : "/collections?audience=" + encodeURIComponent(label)} key={label}
                aria-current={selected ? "true" : undefined}
                className={selected ? "rounded-full bg-[#e1ed9d] px-4 py-2 text-sm font-semibold text-[#20271c]" : "rounded-full border border-white/25 px-4 py-2 text-sm hover:bg-white/10"}>
                {label}
              </Link>;
            })}
          </nav>
          {best.length > 0 ? <ProductGrid products={best} /> : <p className="text-[#d3d7c7]">Rankings appear after eligible delivered sales.</p>}
        </section>
        {trending.length > 0 && (
          <section className="mt-10" aria-labelledby="trending-title">
            <h2 id="trending-title" className="text-2xl font-semibold">Trending this week</h2>
            <p className="mt-2 mb-5 text-sm text-[#d3d7c7]">Based on net units sold in the last seven days.</p>
            <ProductGrid products={trending} />
          </section>
        )}
      </main>
    </>
  );
}
