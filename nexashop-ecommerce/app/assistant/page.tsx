import Link from "next/link";
import { findPublicProduct } from "../../lib/server/catalogue/queries";
import { SiteHeader } from "../components/site-header";
import { AssistantForm } from "./assistant-form";

export default async function AssistantPage({ searchParams }: { searchParams: Promise<{ product?: string | string[] }> }) {
  const { product: slug } = await searchParams;
  const product = typeof slug === "string" && slug.length <= 120 ? await findPublicProduct(slug) : null;
  return (
    <><SiteHeader /><main className="mx-auto max-w-4xl px-6 py-10 sm:px-10">
      <h1 className="font-serif text-5xl">Shopping assistant</h1>
      <p className="mt-3 text-[#d3d7c7]">Ask about outfits, your budget, or collections. Answers use the current Nexashop catalogue.</p>
      {product && <p className="mt-4">Shopping for <Link href={"/products/" + encodeURIComponent(product.slug)} className="font-semibold text-[#e1ed9d] underline">{product.name}</Link></p>}
      <AssistantForm context={product?.slug ?? ""} />
    </main></>
  );
}
