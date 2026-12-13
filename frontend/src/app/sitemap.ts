import type { MetadataRoute } from "next";

import { getArticles } from "@/features/articles/api";
import { getBrands, getCategoryTree, getProducts } from "@/features/catalog/api";
import type { CategoryNode } from "@/features/catalog/schemas";
import { absoluteUrl } from "@/lib/seo";

const flatten = (nodes: CategoryNode[]): CategoryNode[] => nodes.flatMap((n) => [n, ...flatten(n.children)]);

async function allProductSlugs(): Promise<string[]> {
  const slugs: string[] = [];
  for (let page = 1; ; page++) {
    const batch = await getProducts({ page, page_size: 100 });
    slugs.push(...batch.results.map((p) => p.slug));
    if (!batch.next) return slugs;
  }
}

/** Render per request so builds never need the backend; fetches are cached by the data cache. */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, brands, products, articles] = await Promise.all([
    getCategoryTree(), getBrands(), allProductSlugs(), getArticles({ page_size: 100 }),
  ]);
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
    ...articles.results.map((a) => ({ url: absoluteUrl(`/articles/${a.slug}`), changeFrequency: "weekly" as const, priority: 0.6 })),
    ...flatten(categories).map((c) => ({ url: absoluteUrl(`/category/${c.slug}`), changeFrequency: "daily" as const, priority: 0.8 })),
    ...brands.map((b) => ({ url: absoluteUrl(`/brand/${b.slug}`), changeFrequency: "weekly" as const, priority: 0.6 })),
    ...products.map((slug) => ({ url: absoluteUrl(`/product/${slug}`), changeFrequency: "daily" as const, priority: 0.7 })),
  ];
}
