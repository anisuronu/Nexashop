import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Sign in · Nexashop" };

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ next?: string | string[]; registered?: string }>;
}) {
  const { next, registered } = await searchParams;
  const destination = next === "/admin" || next === "/checkout" || next === "/orders" || next === "/recommendations" || next === "/alerts" || next === "/rewards" ? next : "/account";

  return (
    <>
      <h1 className="font-serif text-4xl tracking-tight">Sign in</h1>
      {registered === "1" && <p className="mt-3 text-[#e1ed9d]">Your account is ready. Sign in to continue.</p>}
      {destination === "/admin" && <p className="mt-3 text-[#d3d7c7]">Use your administrator account to continue.</p>}
      <AuthForm mode="login" destination={destination} />
      <p className="mt-6 text-sm text-[#d3d7c7]">
        New to Nexashop? <Link href="/register" className="font-semibold text-[#e1ed9d] underline">Create an account</Link>
      </p>
    </>
  );
}
