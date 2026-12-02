"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "../lib/shopping";
import type { CatalogueProduct } from "../lib/catalogue";
import { idSchema } from "../lib/server/catalogue/validation";
import { savePreferences } from "../lib/server/advanced/personalization";
import { searchImage, VisualSearchError } from "../lib/server/advanced/visual-search";
import { requireUser } from "../lib/server/session";

export type VisualSearchState = { products?: CatalogueProduct[]; error?: string };

export async function findSimilarImage(_: VisualSearchState, form: FormData): Promise<VisualSearchState> {
  const file = form.get("reference");
  if (!(file instanceof File)) return { error: "Choose a photo first." };
  try {
    return { products: await searchImage(file) };
  } catch (error) {
    if (error instanceof VisualSearchError) return { error: error.message };
    console.error("Visual search failed.", error instanceof Error ? error.name : "Unknown error");
    return { error: "Visual search is temporarily unavailable. Try again." };
  }
}

export async function updatePreferences(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/recommendations");
  const enabled = form.get("enabled") === "on";
  const categories = z.array(idSchema).max(8, "Choose up to eight categories.")
    .safeParse(enabled ? [...new Set(form.getAll("categoryId"))] : []);
  if (!categories.success) return { error: categories.error.issues[0].message };

  try {
    if (!await savePreferences(user.id, { enabled, includeHistory: enabled && form.get("includeHistory") === "on", categoryIds: categories.data })) {
      return { error: "One of the categories is unavailable." };
    }
  } catch {
    return { error: "Could not save your preferences. Try again." };
  }
  revalidatePath("/recommendations");
  return { success: enabled ? "Preferences saved." : "Personalization turned off." };
}
