import { Shirt } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { collections, imageURL } from "../lib/catalogue";
import { browseProducts, listCategories } from "../lib/server/catalogue/queries";
import { publicCampaigns } from "../lib/server/discovery/catalogue";
import { popularProducts } from "../lib/server/discovery/sales";
import { shopPath } from "../lib/storefront-filters";
import { SiteHeader } from "./components/site-header";
import { ProductGrid } from "./products/product-grid";
import { CampaignGrid } from "./collections/campaign-grid";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  await connection();
  const [categories, { products }, campaigns, best] = await Promise.all([
    listCategories(),
    browseProducts(1, {}, undefined, 4),
    publicCampaigns(3),
    popularProducts(),
  ]);
  const hero = products.find((product) => product.imageIds.length > 0);
  const roots = categories.filter(({ parentId }) => !parentId);
  const sections = roots.length > 0
    ? roots.map(({ name, slug }) => ({ name, href: shopPath({ category: slug }) }))
    : collections.map((name) => ({ name, href: shopPath({ collection: name }) }));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-14 sm:px-10 sm:py-24">
        <section aria-labelledby="intro" className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div>
            <h1 id="intro" className="font-serif text-6xl leading-[0.96] tracking-tight sm:text-8xl">
              Everyday<br />fashion.
            </h1>
            <p className="mt-6 max-w-sm text-lg leading-relaxed text-[#d3d7c7]">
              Clothing and accessories for men, women and kids.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link href="/products" className="inline-block rounded-full bg-[#e1ed9d] px-6 py-3 font-semibold text-[#20271c] hover:bg-[#f1f8ce]">
                Shop all products
              </Link>
              <a href="#collections" className="font-semibold text-[#e1ed9d] underline">View collections</a>
            </div>
          </div>
          {hero ? (
            <Link href={"/products/" + encodeURIComponent(hero.slug)} className="relative grid min-h-64 overflow-hidden rounded-3xl bg-[#313d29] sm:min-h-80">
              <Image src={imageURL(hero.imageIds[0])} alt={hero.name} fill unoptimized className="object-cover" />
              <span className="absolute bottom-4 left-4 rounded-full bg-[#192017] px-4 py-2 text-sm font-semibold">{hero.name}</span>
            </Link>
          ) : (
            <div aria-hidden="true" className="grid min-h-64 place-items-center rounded-3xl border border-[#9bab71]/40 bg-[#313d29] sm:min-h-80">
              <Shirt size={120} strokeWidth={0.8} className="text-[#e1ed9d]" />
            </div>
          )}
        </section>
        <section id="collections" className="mt-16 scroll-mt-8 border-t border-white/15 pt-8 sm:mt-24" aria-labelledby="collection-title">
          <h2 id="collection-title" className="text-2xl font-semibold">{roots.length ? "Shop by category" : "Shop by collection"}</h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {sections.map(({ name, href }) => (
              <li key={href}>
                <Link href={href} className="block break-words rounded-xl border border-white/15 px-4 py-4 font-medium hover:bg-white/10">{name}</Link>
              </li>
            ))}
          </ul>
        </section>
        {products.length > 0 && (
          <section className="mt-14" aria-labelledby="latest-title">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
              <h2 id="latest-title" className="text-2xl font-semibold">Latest in the shop</h2>
              <Link href="/products" className="text-sm font-semibold text-[#e1ed9d] underline">View all</Link>
            </div>
            <ProductGrid products={products} />
          </section>
        )}
        {campaigns.length > 0 && (
          <section className="mt-14" aria-labelledby="featured-title">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
              <h2 id="featured-title" className="text-2xl font-semibold">Featured collections</h2>
              <Link href="/collections" className="text-sm font-semibold text-[#e1ed9d] underline">Discover</Link>
            </div>
            <CampaignGrid campaigns={campaigns} />
          </section>
        )}
        {best.length > 0 && (
          <section className="mt-14" aria-labelledby="best-title">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
              <h2 id="best-title" className="text-2xl font-semibold">Best sellers</h2>
              <Link href="/collections" className="text-sm font-semibold text-[#e1ed9d] underline">View rankings</Link>
            </div>
            <ProductGrid products={best} />
          </section>
        )}
      </main>
    </>
  );
}
