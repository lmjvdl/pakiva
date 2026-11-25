import { z } from "zod";

export type ArticleNode =
  | { type: "text"; value: string }
  | { type: "element"; tag: string; props: Record<string, string | number | boolean>; children: ArticleNode[] };

export const articleNodeSchema: z.ZodType<ArticleNode> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({ type: z.literal("text"), value: z.string() }),
    z.object({
      type: z.literal("element"),
      tag: z.string(),
      props: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
      children: z.array(articleNodeSchema),
    }),
  ]),
);

export const articleListItemSchema = z.object({
  slug: z.string(),
  title: z.string(),
  excerpt: z.string(),
  cover: z.string().nullable(),
  cover_alt: z.string(),
  tags: z.array(z.string()),
  published_at: z.string().nullable(),
  reading_minutes: z.number(),
});

export const articleDetailSchema = articleListItemSchema.extend({
  content: z.array(articleNodeSchema),
  meta_title: z.string(),
  meta_description: z.string(),
  related_product_slugs: z.array(z.string()),
  updated_at: z.string(),
});

export type ArticleListItem = z.infer<typeof articleListItemSchema>;
export type ArticleDetail = z.infer<typeof articleDetailSchema>;
