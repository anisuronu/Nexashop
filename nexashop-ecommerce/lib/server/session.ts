import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";

export async function getCurrentUser() {
  const requestHeaders = await headers();
  const auth = await getAuth();
  const session = await auth.api.getSession({
    headers: requestHeaders,
    query: { disableRefresh: true, disableCookieCache: true },
  });

  return session?.user;
}

export async function requireUser(destination: "/account" | "/admin" | "/checkout" | "/orders" | "/recommendations" | "/alerts" | "/rewards") {
  const user = await getCurrentUser();
  if (!user) {
    redirect(destination === "/account" ? "/login" : "/login?next=" + destination);
  }

  return user;
}
