import "server-only";

import { apiGet } from "@/lib/api/server";
import { pageSchema } from "@/features/community/schemas";
import { questionSchema } from "@/features/qa/schemas";

export const getQuestions = (slug: string, query: Record<string, string | number | undefined> = {}) =>
  apiGet(`/qa/products/${encodeURIComponent(slug)}/`, pageSchema(questionSchema), { query: { page_size: 5, ...query }, tags: ["qa"] });
