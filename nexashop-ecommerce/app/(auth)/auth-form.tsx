"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "../../lib/auth-client";
import { mergeGuestShopping } from "../shopping-actions";

type AuthFormProps = { mode: "register" } | { mode: "login"; destination: "/account" | "/admin" | "/checkout" | "/orders" | "/recommendations" | "/alerts" | "/rewards" };

const inputClass = "mt-2 w-full rounded-xl border border-white/25 bg-[#192017] px-4 py-3 text-base";

export function AuthForm(props: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const registering = props.mode === "register";

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));

    try {
      const { error } = props.mode === "register"
        ? await authClient.signUp.email({ name: String(form.get("name")).trim(), email, password })
        : await authClient.signIn.email({ email, password });

      if (error) {
        setError(authErrorMessage(error.status, registering));
        setPending(false);
        return;
      }

      if (props.mode === "login") {
        await mergeGuestShopping().catch(() => {});
      }
      router.replace(props.mode === "register" ? "/login?registered=1" : props.destination);
      router.refresh();
    } catch {
      setError("Account services are temporarily unavailable. Try again in a moment.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} method="post" className="mt-7 space-y-5">
      {registering && (
        <label className="block text-sm font-semibold">
          Name
          <input name="name" autoComplete="name" required maxLength={100} className={inputClass} />
        </label>
      )}
      <label className="block text-sm font-semibold">
        Email address
        <input type="email" name="email" autoComplete="email" required maxLength={254} className={inputClass} />
      </label>
      <label className="block text-sm font-semibold">
        Password
        <input
          type="password"
          name="password"
          autoComplete={registering ? "new-password" : "current-password"}
          aria-describedby={registering ? "password-help" : undefined}
          required
          minLength={registering ? 12 : undefined}
          maxLength={128}
          className={inputClass}
        />
      </label>
      {registering && <p id="password-help" className="text-sm text-[#d3d7c7]">Use at least 12 characters.</p>}
      {error && <p role="alert" className="text-sm text-[#ffc3ae]">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-[#e1ed9d] px-6 py-3 font-semibold text-[#20271c] hover:bg-[#f1f8ce] disabled:opacity-60"
      >
        {pending ? "Please wait…" : registering ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}

function authErrorMessage(status: number, registering: boolean) {
  if (status === 429) return "Too many attempts. Wait a minute and try again.";
  if (status >= 500) return "Account services are temporarily unavailable. Try again in a moment.";
  return registering
    ? "Check your details or sign in if you already have an account."
    : "The email address or password is incorrect.";
}
