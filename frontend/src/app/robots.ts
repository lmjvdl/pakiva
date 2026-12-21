import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/cart", "/checkout", "/profile", "/orders", "/returns", "/tickets", "/payment", "/login", "/session", "/bff", "/bff-admin", "/admin", "/admin-session", "/search", "/gone"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
