import type { ReactNode } from "react";
import { SiteHeader } from "../components/site-header";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-md px-6 py-12 sm:py-20">
        <div className="rounded-3xl border border-white/15 bg-[#222c1e] p-6 sm:p-9">
          {children}
        </div>
      </main>
    </>
  );
}
