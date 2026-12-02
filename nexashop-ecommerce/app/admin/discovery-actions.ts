"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "../../lib/shopping";
import { campaignInput, discoveryErrorMessage, outfitInput, saveCampaign, saveOutfit } from "../../lib/server/discovery/configuration";
import { requireUser } from "../../lib/server/session";

export async function updateCampaign(_: ActionState, form: FormData): Promise<ActionState> {
  if ((await requireUser("/admin")).role !== "admin") return { error: "Administrator access required." };
  const parsed = campaignInput.safeParse({
    ...Object.fromEntries(form),
    active: form.get("active") === "on",
    removeBanner: form.get("removeBanner") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    const file = form.get("banner");
    await saveCampaign(parsed.data, file instanceof File && file.size ? file : undefined);
  } catch (error) {
    return { error: discoveryErrorMessage(error) };
  }
  revalidatePath("/");
  revalidatePath("/collections", "layout");
  revalidatePath("/admin/collections");
  return { success: "Collection saved." };
}

export async function updateOutfit(_: ActionState, form: FormData): Promise<ActionState> {
  if ((await requireUser("/admin")).role !== "admin") return { error: "Administrator access required." };
  const text = (name: string, fallback = "") => form.get(name) ?? fallback;
  const parsed = outfitInput.safeParse({
    id: text("id"), kind: text("kind"), name: text("name"), sourceCategory: text("sourceCategory"),
    targetCategory: text("targetCategory"), sourceCode: text("sourceCode"), products: text("products"),
    match: text("match", "any"), rank: text("rank"), active: form.get("active") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    await saveOutfit(parsed.data);
  } catch (error) {
    return { error: discoveryErrorMessage(error) };
  }
  revalidatePath("/admin/outfits");
  revalidatePath("/products", "layout");
  return { success: "Outfit rule saved." };
}
