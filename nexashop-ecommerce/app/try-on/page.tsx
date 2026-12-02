import Link from "next/link";
import { imageURL } from "../../lib/catalogue";
import { findPublicProduct } from "../../lib/server/catalogue/queries";
import { SiteHeader } from "../components/site-header";
import { TryOnStudio } from "./try-on-studio";

export default async function TryOnPage({ searchParams }: { searchParams: Promise<{ product?: string | string[] }> }) {
  const { product: slug } = await searchParams;
  const product = typeof slug === "string" && slug.length <= 120 ? await findPublicProduct(slug) : null;

  return (
    <><SiteHeader /><main className="mx-auto max-w-6xl px-6 py-10 sm:px-10">
      <h1 className="font-serif text-5xl">Virtual try-on</h1>
      <p className="mt-3 max-w-2xl text-[#d3d7c7]">Place a garment photo over your own photo and adjust its position. This is an approximate 2D preview. Photos stay in this browser.</p>
      {product && <Link href={"/products/" + encodeURIComponent(product.slug)} className="mt-4 inline-flex font-semibold text-[#e1ed9d] underline">{product.name}</Link>}
      <TryOnStudio key={product?.slug ?? ""} productPhoto={product?.imageIds[0] ? imageURL(product.imageIds[0]) : undefined} />
    </main></>
  );
}
