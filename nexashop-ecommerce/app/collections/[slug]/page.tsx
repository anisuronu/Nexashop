import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { imageURL } from "../../../lib/catalogue";
import { findLiveCampaign, publicCampaign } from "../../../lib/server/discovery/catalogue";
import { SiteHeader } from "../../components/site-header";
import { ProductGrid } from "../../products/product-grid";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const campaign = await findLiveCampaign((await params).slug);
  if (!campaign) return {};
  return {
    title: campaign.name + " · Nexashop",
    description: campaign.description.slice(0, 160),
    alternates: { canonical: `/collections/${encodeURIComponent(campaign.slug)}` },
  };
}

export default async function CollectionPage({ params }: Props) {
  const featured = await publicCampaign((await params).slug);
  if (!featured) notFound();
  const { campaign, products } = featured;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10">
        <Link href="/collections" className="text-sm font-semibold text-[#e1ed9d] underline">All collections</Link>
        <section className="mt-5 overflow-hidden rounded-2xl border border-white/15 bg-[#222c1e]">
          {campaign.bannerId && <div className="relative aspect-[3/1] min-h-40"><Image src={imageURL(String(campaign.bannerId))} alt="" fill unoptimized className="object-cover" /></div>}
          <div className="p-6">
            <h1 className="break-words font-serif text-4xl sm:text-5xl">{campaign.name}</h1>
            <p className="mt-3 whitespace-pre-line break-words text-[#d3d7c7]">{campaign.description}</p>
          </div>
        </section>
        <section className="mt-8" aria-label="Collection products">
          {products.length > 0 ? <ProductGrid products={products} /> : <p className="text-[#d3d7c7]">Products will appear as they become available.</p>}
        </section>
      </main>
    </>
  );
}
