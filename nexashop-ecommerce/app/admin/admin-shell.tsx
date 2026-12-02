import Link from "next/link";
import type { ReactNode } from "react";

const navigation = [
  { name: "Overview", href: "/admin" },
  { name: "Categories", href: "/admin/categories" },
  { name: "Products", href: "/admin/products" },
  { name: "Inventory", href: "/admin/inventory" },
  { name: "Orders", href: "/admin/orders" },
  { name: "Collections", href: "/admin/collections" },
  { name: "Outfits", href: "/admin/outfits" },
  { name: "Sales reports", href: "/admin/reports" },
  { name: "Promotions", href: "/admin/promotions" },
  { name: "Reviews", href: "/admin/reviews" },
] as const;

export function AdminShell({ section, children }: { section: typeof navigation[number]["name"]; children: ReactNode }) {
  return (
    <>
      <header className="border-b border-white/15">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5 sm:px-10">
          <Link href="/admin" className="text-xl font-bold tracking-tight">Nexashop Admin</Link>
          <Link href="/account" className="font-semibold text-[#e1ed9d] hover:underline">My account</Link>
        </div>
      </header>
      <main className="mx-auto grid max-w-6xl gap-6 px-6 py-10 sm:px-10 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <nav aria-label="Administration" className="flex flex-wrap gap-1 self-start rounded-2xl border border-white/15 p-3 lg:grid">
          {navigation.map(({ name, href }) => (
            <Link key={href} href={href} aria-current={section === name ? "page" : undefined}
              className={section === name ? "rounded-lg bg-[#313d29] px-3 py-2 font-semibold" : "rounded-lg px-3 py-2 hover:bg-white/10"}>
              {name}
            </Link>
          ))}
        </nav>
        <div className="min-w-0">{children}</div>
      </main>
    </>
  );
}
