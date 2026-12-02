import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getCurrentUser } from "../session";

export const guestCookieName = "nexashop_guest";
const guestLifetime = 30 * 24 * 60 * 60;

export type ShoppingIdentity = {
  owner: string;
  previousGuest?: string;
  expiresAt?: Date;
};

export async function shoppingIdentity(createGuest = false): Promise<ShoppingIdentity | null> {
  const cookieStore = await cookies();
  const user = await getCurrentUser();
  let token = cookieStore.get(guestCookieName)?.value;

  if (!token || !/^[a-f0-9]{48}$/.test(token)) {
    if (user) return { owner: "user:" + user.id };
    if (!createGuest) return null;
    token = randomBytes(24).toString("hex");
  }

  const guest = "guest:" + createHash("sha256").update(token).digest("hex");
  if (user) return { owner: "user:" + user.id, previousGuest: guest };

  if (createGuest) {
    cookieStore.set(guestCookieName, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: guestLifetime,
    });
  }
  return { owner: guest, expiresAt: new Date(Date.now() + guestLifetime * 1000) };
}
