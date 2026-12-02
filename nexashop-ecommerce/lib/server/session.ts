import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";

export async function requireUser(destination: "/account" | "/admin") {
  const requestHeaders = await headers();
  const auth = await getAuth();
  const session = await auth.api.getSession({
    headers: requestHeaders,
    query: { disableRefresh: true, disableCookieCache: true },
  });

  if (!session) {
    redirect(destination === "/admin" ? "/login?next=/admin" : "/login");
  }

  return session.user;
}
