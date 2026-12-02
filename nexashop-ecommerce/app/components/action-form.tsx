"use client";

import { startTransition, useActionState, type ReactNode, type SubmitEvent } from "react";
import { buttonClass, secondaryClass } from "./form-styles";
import type { ActionState } from "../../lib/shopping";

export function ActionForm({ action, children, label, secondary = false }: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  children: ReactNode;
  label: string;
  secondary?: boolean;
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
      <div><button className={secondary ? secondaryClass + " disabled:opacity-60" : buttonClass} disabled={pending}>{pending ? "Saving…" : label}</button></div>
    </form>
  );
}
