"use client";

import { startTransition, useActionState, type ReactNode, type SubmitEvent } from "react";
import type { CatalogueActionState } from "./catalogue-actions";

import { buttonClass } from "./form-styles";

export function ActionForm({ action, children, label }: {
  action: (state: CatalogueActionState, form: FormData) => Promise<CatalogueActionState>;
  children: ReactNode;
  label: string;
}) {
  const [state, submit, pending] = useActionState(action, {});

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => submit(data));
  }

  return (
    <form action={submit} onSubmit={handleSubmit} className="grid gap-5">
      {children}
      {state.error && <p className="text-[#ffc3ae]" role="alert">{state.error}</p>}
      {state.success && <p className="text-[#e1ed9d]" role="status">{state.success}</p>}
      <div><button className={buttonClass} disabled={pending}>{pending ? "Saving…" : label}</button></div>
    </form>
  );
}
