import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { Product } from "../lib/server/catalogue/models";
import { connectDatabase } from "../lib/server/database";
import { Campaign, liveCampaign } from "../lib/server/discovery/models";
import { siteOrigin } from "../lib/server/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  await connectDatabase();
  const [products, campaigns] = await Promise.all([
    Product.find({ status: "active" }).select("slug updatedAt").lean(),
    Campaign.find(liveCampaign()).select("slug updatedAt").lean(),
  ]);
  const origin = siteOrigin();
  const url = (path: string) => new URL(path, origin).href;

  return [
    ...["/", "/products", "/collections", "/offers"].map((path) => ({ url: url(path) })),
    ...products.map(({ slug, updatedAt }) => ({
      url: url(`/products/${encodeURIComponent(slug)}`),
      lastModified: updatedAt,
    })),
    ...campaigns.map(({ slug, updatedAt }) => ({
      url: url(`/collections/${encodeURIComponent(slug)}`),
      lastModified: updatedAt,
    })),
  ];
}
