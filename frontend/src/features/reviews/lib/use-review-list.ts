"use client";

import { usePagedList } from "@/features/community/lib/use-paged-list";
import { reviewSchema, type Review } from "@/features/reviews/schemas";

export type ReviewSort = "newest" | "helpful" | "highest" | "lowest";
const PAGE_SIZE = 5;

/** Sorting and star filtering of a product's public reviews on top of the shared load-more list. */
export function useReviewList(slug: string, initial: { results: Review[]; count: number }) {
  const list = usePagedList(`/reviews/products/${encodeURIComponent(slug)}/`, reviewSchema, initial, PAGE_SIZE);
  const sort = (list.query.sort as ReviewSort | undefined) ?? "newest";
  const rating = list.query.rating ? Number(list.query.rating) : null;
  return {
    ...list,
    sort,
    rating,
    setSort: (value: ReviewSort) => list.applyQuery({ sort: value }),
    setRating: (value: number | null) => list.applyQuery({ rating: value ? String(value) : "" }),
  };
}
