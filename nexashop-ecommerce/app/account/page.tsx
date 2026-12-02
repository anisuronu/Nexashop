import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "../../lib/server/session";
import { SignOut } from "../components/sign-out";
import { SiteHeader } from "../components/site-header";

export const metadata: Metadata = { title: "My account · Nexashop" };

export default async function AccountPage() {
  const user = await requireUser("/account");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-12 sm:px-10">
        <h1 className="font-serif text-5xl tracking-tight">My account</h1>
        <dl className="mt-8 max-w-lg space-y-5 rounded-3xl border border-white/15 bg-[#222c1e] p-6">
          <div>
            <dt className="text-sm text-[#d3d7c7]">Name</dt>
            <dd className="mt-1 break-words text-lg font-semibold">{user.name}</dd>
          </div>
          <div>
            <dt className="text-sm text-[#d3d7c7]">Email address</dt>
            <dd className="mt-1 break-words text-lg font-semibold">{user.email}</dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap items-start gap-4">
          {user.role === "admin" && <Link href="/admin" className="rounded-full bg-[#e1ed9d] px-5 py-2.5 font-semibold text-[#20271c]">Open admin</Link>}
          <Link href="/wishlist" className="rounded-full border border-white/35 px-5 py-2.5 font-semibold hover:bg-white/10">Wishlist</Link>
          <Link href="/orders" className="rounded-full border border-white/35 px-5 py-2.5 font-semibold hover:bg-white/10">My orders</Link>
          <Link href="/recommendations" className="rounded-full border border-white/35 px-5 py-2.5 font-semibold hover:bg-white/10">For you</Link>
          <Link href="/alerts" className="rounded-full border border-white/35 px-5 py-2.5 font-semibold hover:bg-white/10">Shopping alerts</Link>
          <Link href="/rewards" className="rounded-full border border-white/35 px-5 py-2.5 font-semibold hover:bg-white/10">Rewards</Link>
          <SignOut />
        </div>
      </main>
    </>
  );
}
