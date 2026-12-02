import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { attributeLabels, imageURL, money } from "../../../lib/catalogue";
import { findPublicProduct } from "../../../lib/server/catalogue/queries";
import { matchingOutfit } from "../../../lib/server/discovery/catalogue";
import { relatedPurchases } from "../../../lib/server/discovery/sales";
import { SiteHeader } from "../../components/site-header";
import { ProductPhoto } from "../product-image";
import { PurchaseOptions } from "../purchase-options";
import { LookOptions } from "../look-options";
import { ProductGrid } from "../product-grid";
import { getCurrentUser } from "../../../lib/server/session";
import { ProductReviews } from "../product-reviews";
import { ProductAlerts, SizeGuide } from "../size-and-watch";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await findPublicProduct((await params).slug);
  if (!product) return {};
  const title = (product.attributes.seoTitle || product.name) + " · Nexashop";
  const description = product.attributes.seoDescription || product.description.slice(0, 160);
  const url = `/products/${encodeURIComponent(product.slug)}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images: product.imageIds[0] ? [imageURL(product.imageIds[0])] : [] },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await findPublicProduct((await params).slug);
  if (!product) notFound();
  const [look, related, user] = await Promise.all([matchingOutfit(product), relatedPurchases(product.id), getCurrentUser()]);
  const availableVariants = product.variants.filter((variant) => !variant.archived);
  const attributes = Object.entries(attributeLabels).filter(([key]) => !["tags", "seoTitle", "seoDescription"].includes(key));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-8 sm:px-10 sm:py-12">
        <Link href="/products" className="font-semibold text-[#e1ed9d] underline">Shop all products</Link>
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div className="grid gap-3">
            <ProductPhoto id={product.imageIds[0]} name={product.name} />
            {product.imageIds.length > 1 && (
              <div className="grid grid-cols-3 gap-3">
                {product.imageIds.slice(1).map((id, index) => <ProductPhoto key={id} id={id} name={product.name + " image " + (index + 2)} />)}
              </div>
            )}
          </div>
          <section>
            <p className="text-sm font-semibold text-[#e1ed9d]">{product.collection}</p>
            <h1 className="mt-2 break-words font-serif text-4xl sm:text-5xl">{product.name}</h1>
            <p className="mt-4 flex flex-wrap items-baseline gap-3 text-2xl">
              {money(product.salePrice ?? product.price)}
              {product.salePrice !== null && <s className="text-base text-[#d3d7c7]">{money(product.price)}</s>}
            </p>
            {product.description && <p className="mt-5 whitespace-pre-line break-words text-[#d3d7c7]">{product.description}</p>}
            <PurchaseOptions product={product} />
            <SizeGuide product={product} />
            <ProductAlerts product={product} signedIn={Boolean(user)} />
            <Link href={"/assistant?product=" + encodeURIComponent(product.slug)} className="mt-4 inline-flex text-sm font-semibold text-[#e1ed9d] underline">Ask about this item</Link>
            {product.imageIds[0] && <Link href={"/try-on?product=" + encodeURIComponent(product.slug)} className="mt-4 ml-4 inline-flex text-sm font-semibold text-[#e1ed9d] underline">Preview on your photo</Link>}
            <dl className="mt-6 flex flex-wrap gap-x-5 gap-y-3">
              {attributes.map(([key, label]) => {
                const value = product.attributes[key as keyof typeof attributeLabels];
                return value && <div key={key} className="min-w-24"><dt className="text-sm text-[#d3d7c7]">{label}</dt><dd className="font-semibold">{value}</dd></div>;
              })}
            </dl>
            <h2 className="mt-8 mb-3 text-xl font-semibold">Sizes and colours</h2>
            <ul className="grid gap-2">
              {availableVariants.map(({ sku, size, color, stock }) => (
                <li key={sku} className="flex flex-wrap justify-between gap-2 rounded-xl border border-white/15 px-4 py-3">
                  <span>{size} · {color}</span>
                  <span className={stock ? "text-[#e1ed9d]" : "text-[#d3d7c7]"}>{stock ? "In stock" : "Sold out"}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        {look && (
          <section className="mt-12 border-t border-white/15 pt-8" aria-labelledby="complete-look">
            <h2 id="complete-look" className="font-serif text-4xl">Complete your look</h2>
            <p className="mt-2 mb-5 text-[#d3d7c7]">{look.name}</p>
            <LookOptions products={[product, ...look.products]} allowSave />
          </section>
        )}
        {([
          { id: "frequently", title: "Frequently bought together", products: related.frequently },
          { id: "also", title: "Customers also bought", products: related.also },
        ]).map(({ id, title, products }) => products.length > 0 && (
          <section key={id} className="mt-12 border-t border-white/15 pt-8" aria-labelledby={id + "-purchases"}>
            <h2 id={id + "-purchases"} className="mb-5 font-serif text-4xl">{title}</h2>
            <ProductGrid products={products} />
          </section>
        ))}
        <ProductReviews productId={product.id} accountId={user?.id} />
      </main>
    </>
  );
}
