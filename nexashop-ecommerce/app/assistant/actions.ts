"use server";

import { z } from "zod";
import type { ShoppingThread } from "../../lib/assistant";
import { answerShopping } from "../../lib/server/advanced/assistant";

const schema = z.object({ question: z.string().trim().min(2).max(240), context: z.string().max(120) });

export async function askAssistant(previous: ShoppingThread, form: FormData): Promise<ShoppingThread> {
  const input = schema.safeParse({ question: form.get("question"), context: form.get("context") });
  const turns = Array.isArray(previous?.turns) ? previous.turns.slice(-4).flatMap((turn) => (
    typeof turn?.question === "string" && typeof turn.answer?.text === "string"
      ? [{ question: turn.question.slice(0, 240), answer: { text: turn.answer.text.slice(0, 1000), products: [] } }]
      : []
  )) : [];
  if (!input.success) return { turns, error: "Enter a question between 2 and 240 characters." };
  try {
    return { turns: [...turns, { question: input.data.question, answer: await answerShopping(input.data.question, input.data.context) }] };
  } catch (error) {
    console.error("Shopping assistant failed.", error instanceof Error ? error.name : "Unknown error");
    return { turns, error: "The shopping assistant is temporarily unavailable. Try again." };
  }
}
