"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "../../lib/auth-client";

export function SignOut() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);

    try {
      const { error } = await authClient.signOut();
      if (!error) {
        router.replace("/");
        router.refresh();
        return;
      }
    } catch {
      // Keep the current view available so the user can retry.
    }

    setFailed(true);
    setPending(false);
  }

  return (
    <div>
      <button type="button" onClick={signOut} disabled={pending} className="rounded-full border border-white/35 px-5 py-2.5 font-semibold hover:bg-white/10 disabled:opacity-60">
        {pending ? "Signing out…" : "Sign out"}
      </button>
      {failed && <p className="mt-2 text-sm text-[#ffc3ae]" role="alert">Could not sign out. Try again.</p>}
    </div>
  );
}
