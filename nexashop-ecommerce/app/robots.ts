import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { indexingEnabled, siteOrigin } from "../lib/server/site-url";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  if (!indexingEnabled()) return { rules: { userAgent: "*", disallow: "/" } };

  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: new URL("/sitemap.xml", siteOrigin()).href,
  };
}
