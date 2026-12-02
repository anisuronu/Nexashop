import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "../../lib/server/session";
import { SignOut } from "../components/sign-out";

export const metadata: Metadata = { title: "Administration · Nexashop" };

export default async function AdminPage() {
  const user = await requireUser("/admin");

  if (user.role !== "admin") {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="font-serif text-4xl">Administrator access required</h1>
        <p className="my-5 text-[#d3d7c7]">Sign in with an administrator account to access this area.</p>
        <div className="flex flex-wrap items-start gap-4">
          <Link href="/account" className="rounded-full bg-[#e1ed9d] px-5 py-2.5 font-semibold text-[#20271c]">My account</Link>
          <SignOut />
        </div>
      </main>
    );
  }

  return (
    <>
      <header className="border-b border-white/15">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5 sm:px-10">
          <Link href="/" className="text-xl font-bold tracking-tight">Nexashop Admin</Link>
          <Link href="/account" className="font-semibold text-[#e1ed9d] hover:underline">My account</Link>
        </div>
      </header>
      <main className="mx-auto grid max-w-6xl gap-6 px-6 py-12 sm:px-10 lg:grid-cols-[14rem_1fr]">
        <nav aria-label="Administration" className="self-start rounded-2xl border border-white/15 p-4">
          <Link href="/admin" aria-current="page" className="block rounded-xl bg-[#313d29] px-4 py-3 font-semibold">Overview</Link>
        </nav>
        <section className="rounded-3xl border border-white/15 bg-[#222c1e] p-6 sm:p-9">
          <h1 className="font-serif text-4xl sm:text-5xl">Administration</h1>
          <p className="mt-4 mb-6 break-words text-[#d3d7c7]">Signed in as {user.name}.</p>
          <SignOut />
        </section>
      </main>
    </>
  );
}
