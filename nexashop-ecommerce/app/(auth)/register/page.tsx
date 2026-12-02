import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Create account · Nexashop" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="font-serif text-4xl tracking-tight">Create an account</h1>
      <AuthForm mode="register" />
      <p className="mt-6 text-sm text-[#d3d7c7]">
        Already registered? <Link href="/login" className="font-semibold text-[#e1ed9d] underline">Sign in</Link>
      </p>
    </>
  );
}
