import "server-only";

import { apiGet } from "@/lib/api/server";
import { pageSchema } from "@/features/community/schemas";
import { ratingSummarySchema, reviewSchema } from "@/features/reviews/schemas";

const base = (slug: string) => `/reviews/products/${encodeURIComponent(slug)}/`;

export const getRatingSummary = (slug: string) => apiGet(`${base(slug)}summary/`, ratingSummarySchema, { tags: ["reviews"] });

export const getReviews = (slug: string, query: Record<string, string | number | undefined> = {}) =>
  apiGet(base(slug), pageSchema(reviewSchema), { query: { page_size: 5, ...query }, tags: ["reviews"] });
