import type { RatingSummary } from "@/features/reviews/schemas";

export interface DistributionRow {
  stars: number;
  count: number;
  percent: number;
}

/** Rows from 5 to 1 stars with each level's share of all reviews (0 when there are none). */
export function distributionRows(summary: Pick<RatingSummary, "count" | "distribution">): DistributionRow[] {
  return [5, 4, 3, 2, 1].map((stars) => {
    const count = summary.distribution[String(stars)] ?? 0;
    return { stars, count, percent: summary.count > 0 ? Math.round((count * 100) / summary.count) : 0 };
  });
}
