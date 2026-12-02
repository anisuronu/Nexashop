import { Shirt, ShoppingBag } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <>
      <header className="border-b border-white/15">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 sm:px-10">
          <Link href="/" className="flex items-center gap-3 text-xl font-bold tracking-tight">
            <ShoppingBag size={22} aria-hidden="true" />
            Nexashop
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-14 sm:px-10 sm:py-24">
        <section aria-labelledby="intro" className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div>
            <p className="mb-5 text-sm font-semibold text-[#e1ed9d]">Storefront preview</p>
            <h1 id="intro" className="font-serif text-6xl leading-[0.96] tracking-tight sm:text-8xl">
              Everyday<br />fashion.
            </h1>
            <p className="mt-6 max-w-sm text-lg leading-relaxed text-[#d3d7c7]">
              Clothing and accessories for men, women and kids.
            </p>
            <a href="#collections" className="mt-8 inline-block rounded-full bg-[#e1ed9d] px-6 py-3 font-semibold text-[#20271c] hover:bg-[#f1f8ce]">
              View collections
            </a>
          </div>
          <div aria-hidden="true" className="grid min-h-64 place-items-center rounded-3xl border border-[#9bab71]/40 bg-[#313d29] sm:min-h-80">
            <Shirt size={120} strokeWidth={0.8} className="text-[#e1ed9d]" />
          </div>
        </section>
        <section id="collections" className="mt-16 scroll-mt-8 border-t border-white/15 pt-8 sm:mt-24" aria-labelledby="collection-title">
          <h2 id="collection-title" className="text-2xl font-semibold">Planned collections</h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {["Men", "Women", "Kids", "Accessories"].map((collection) => (
              <li key={collection} className="rounded-xl border border-white/15 px-4 py-4 font-medium">{collection}</li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
