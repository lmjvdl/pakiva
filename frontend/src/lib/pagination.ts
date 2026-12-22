export type PageItem = number | "gap";

const EDGE = 3;
/** A compact strip never shows more than this many cells, so it fits a phone. */
const COMPACT_CELLS = 7;

const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** Sort, drop duplicates and pages out of range, and mark every hole; a hole of one page shows that page instead. */
function withGaps(pages: readonly number[], total: number): PageItem[] {
  const sorted = [...new Set(pages)].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  return sorted.flatMap((n, index): PageItem[] => {
    const missing = n - (sorted[index - 1] ?? 0) - 1;
    if (missing === 0) return [n];
    return [missing === 1 ? n - 1 : "gap", n];
  });
}

/** First three, last three and the pages around the current one, e.g. `1 2 3 … 7 8 9 … 18 19 20`. */
export function pageItems(page: number, total: number): PageItem[] {
  return withGaps([...range(1, EDGE), ...range(page - 1, page + 1), ...range(total - EDGE + 1, total)], total);
}

/** Phone version of `pageItems`: the first and last three near the ends, `1 … 7 8 9 … 20` in the middle. */
export function compactPageItems(page: number, total: number): PageItem[] {
  if (total <= COMPACT_CELLS) return range(1, total);
  const nearEdge = page <= EDGE || page > total - EDGE;
  return withGaps(nearEdge ? [...range(1, EDGE), ...range(total - EDGE + 1, total)] : [1, ...range(page - 1, page + 1), total], total);
}
