"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="font-serif text-4xl">This page is temporarily unavailable</h1>
      <div className="mt-6 flex flex-wrap items-center gap-5">
        <button type="button" onClick={reset} className="rounded-full bg-[#e1ed9d] px-5 py-2.5 font-semibold text-[#20271c]">Try again</button>
        <Link href="/" className="font-semibold text-[#e1ed9d] underline">Back to Nexashop</Link>
      </div>
    </main>
  );
}
