export function siteOrigin() {
  const value = process.env.NEXASHOP_SITE_URL || process.env.BETTER_AUTH_URL || "http://127.0.0.1:3000";
  const url = new URL(value);

  if (!["http:", "https:"].includes(url.protocol) || url.href !== url.origin + "/") {
    throw new Error("NEXASHOP_SITE_URL or BETTER_AUTH_URL must be an HTTP(S) origin");
  }

  return url.origin;
}

export function indexingEnabled() {
  return process.env.NODE_ENV === "production"
    && Boolean(process.env.NEXASHOP_SITE_URL)
    && siteOrigin().startsWith("https://");
}
