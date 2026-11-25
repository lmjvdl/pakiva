import "server-only";

import { apiGet } from "@/lib/api/server";
import { serverEnv } from "@/lib/env/server";
import { paginatedSchema } from "@/features/catalog/schemas";
import { articleDetailSchema, articleListItemSchema } from "@/features/articles/schemas";

export const getArticles = (query: Record<string, string | number | undefined> = {}) =>
  apiGet("/content/articles/", paginatedSchema(articleListItemSchema), {
    query: { page_size: serverEnv.PRODUCTS_PAGE_SIZE, ...query },
    tags: ["articles"],
  });

export const getArticle = (slug: string) =>
  apiGet(`/content/articles/${encodeURIComponent(slug)}/`, articleDetailSchema, { tags: ["articles"] });
