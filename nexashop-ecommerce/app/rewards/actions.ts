"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "../../lib/shopping";
import { claimReferral, enableReferral, RewardsError } from "../../lib/server/rewards/service";
import { requireUser } from "../../lib/server/session";

export async function changeReferral(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/rewards");
  const operation = form.get("operation");
  try {
    if (operation === "enable") {
      await enableReferral(user.id);
    } else if (operation === "claim") {
      const code = z.string().trim().toUpperCase().regex(/^NX[A-F0-9]{10}$/).safeParse(form.get("code"));
      if (!code.success) return { error: "Enter a valid Nexashop referral code." };
      await claimReferral(user.id, code.data);
    } else {
      return { error: "Choose a valid referral action." };
    }
  } catch (error) {
    return { error: error instanceof RewardsError ? error.message : "Could not save your referral settings. Try again." };
  }

  revalidatePath("/rewards");
  return { success: operation === "enable" ? "Your referral code is ready." : "Referral code linked." };
}
