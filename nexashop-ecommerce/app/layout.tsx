import type { Metadata } from "next";
import type { ReactNode } from "react";
import { indexingEnabled, siteOrigin } from "../lib/server/site-url";
import "./globals.css";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteOrigin()),
    title: "Nexashop",
    description: "Shop clothing and discover fashion collections with Nexashop in Bangladesh.",
    robots: { index: indexingEnabled() },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
