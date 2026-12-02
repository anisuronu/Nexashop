import { ShoppingBag } from "lucide-react";
import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-white/15">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5 sm:px-10">
        <Link href="/" className="flex items-center gap-3 text-xl font-bold tracking-tight">
          <ShoppingBag size={22} aria-hidden="true" />
          Nexashop
        </Link>
        <nav aria-label="Store" className="flex items-center gap-4 text-sm font-semibold text-[#e1ed9d] sm:gap-6">
          <Link href="/products" className="hover:underline">Shop</Link>
          <Link href="/account" className="hover:underline">Account</Link>
        </nav>
      </div>
    </header>
  );
}
