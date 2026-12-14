import type { MetadataRoute } from "next";

import { getSitemapEntries } from "@/features/seo/api";
import type { SitemapEntry } from "@/features/seo/schemas";
import { absoluteUrl } from "@/lib/seo";

type ChangeFrequency = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

const pages = (prefix: string, entries: SitemapEntry[], changeFrequency: ChangeFrequency, priority: number): MetadataRoute.Sitemap =>
  entries.map((entry) => ({
    url: absoluteUrl(`${prefix}${entry.slug}`),
    lastModified: entry.updated_at,
    changeFrequency,
    priority,
  }));

/** Render per request so builds never need the backend; fetches are cached by the data cache. */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, categories, brands, articles } = await getSitemapEntries();
  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/products"), changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/amazing"), changeFrequency: "daily", priority: 0.8 },
    { url: absoluteUrl("/articles"), changeFrequency: "daily", priority: 0.6 },
    { url: absoluteUrl("/contact"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/surveys"), changeFrequency: "weekly", priority: 0.4 },
    { url: absoluteUrl("/return-policy"), changeFrequency: "monthly", priority: 0.4 },
    ...["/terms", "/privacy", "/shipping", "/payment-methods"].map((path) => ({ url: absoluteUrl(path), changeFrequency: "yearly" as const, priority: 0.3 })),
    { url: absoluteUrl("/feedback"), changeFrequency: "monthly", priority: 0.4 },
    ...pages("/articles/", articles, "weekly", 0.6),
    ...pages("/category/", categories, "daily", 0.8),
    ...pages("/brand/", brands, "weekly", 0.6),
    ...pages("/product/", products, "daily", 0.7),
  ];
}
