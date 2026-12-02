"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonClass, fieldClass, secondaryClass } from "../components/form-styles";
import { ProductGrid } from "../products/product-grid";
import { askAssistant } from "./actions";

export function AssistantForm({ context }: { context: string }) {
  const [state, action, pending] = useActionState(askAssistant, { turns: [] });
  return (
    <div className="mt-6 grid gap-5">
      {state.turns.length > 0 && (
        <ol className="grid gap-4" aria-label="Conversation" aria-live="polite">
          {state.turns.map(({ question, answer }, index) => (
            <li key={index} className="grid gap-3">
              <p className="ml-auto max-w-xl break-words rounded-2xl bg-[#313d29] px-4 py-3">{question}</p>
              <div className="rounded-2xl border border-white/15 bg-[#222c1e] p-4">
                <p className="break-words">{answer.text}</p>
                {answer.products.length > 0 && <div className="mt-4"><ProductGrid products={answer.products} /></div>}
                {answer.href && <Link href={answer.href} className="mt-4 inline-flex font-semibold text-[#e1ed9d] underline">{answer.link}</Link>}
              </div>
            </li>
          ))}
        </ol>
      )}
      <form action={action} className="grid gap-4 rounded-2xl border border-white/15 p-5">
        <input name="context" type="hidden" value={context} />
        <label className="font-semibold">Ask about products
          <textarea className={fieldClass} name="question" required minLength={2} maxLength={240} rows={2} placeholder="What are you shopping for?" />
        </label>
        {state.error && <p className="text-sm text-[#ffc3ae]" role="alert">{state.error}</p>}
        <div><button className={buttonClass} disabled={pending}>{pending ? "Looking up products…" : "Send"}</button></div>
      </form>
      {!state.turns.length && (
        <div className="flex flex-wrap gap-2">
          {["Casual outfit under BDT 2500", "Show me winter collections", context ? "What matches this item?" : "Find something similar to my photo"].map((question) => (
            <form key={question} action={action}>
              <input name="context" type="hidden" value={context} />
              <input name="question" type="hidden" value={question} />
              <button className={secondaryClass} disabled={pending}>{question}</button>
            </form>
          ))}
        </div>
      )}
    </div>
  );
}
