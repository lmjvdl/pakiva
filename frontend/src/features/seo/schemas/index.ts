import { z } from "zod";

const sitemapEntrySchema = z.object({ slug: z.string(), updated_at: z.string() });

export const sitemapEntriesSchema = z.object({
  products: z.array(sitemapEntrySchema),
  categories: z.array(sitemapEntrySchema),
  brands: z.array(sitemapEntrySchema),
  articles: z.array(sitemapEntrySchema),
});

export type SitemapEntry = z.infer<typeof sitemapEntrySchema>;
export type SitemapEntries = z.infer<typeof sitemapEntriesSchema>;
