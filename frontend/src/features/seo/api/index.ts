import "server-only";

import { apiGet } from "@/lib/api/server";
import { sitemapEntriesSchema } from "@/features/seo/schemas";

/** Every public slug with its last change (one light backend call; tagged so catalog/article edits refresh it). */
export const getSitemapEntries = () =>
  apiGet("/seo/sitemap/", sitemapEntriesSchema, { tags: ["products", "categories", "brands", "articles"] });
