import "server-only";

import { apiGet } from "@/lib/api/server";
import { pageSchema } from "@/features/community/schemas";
import { commentSchema } from "@/features/comments/schemas";

export const getComments = (slug: string) =>
  apiGet(`/comments/articles/${encodeURIComponent(slug)}/`, pageSchema(commentSchema), { query: { page_size: 10 }, tags: ["comments"] });
