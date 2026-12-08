import { ThumbsUp } from "lucide-react";

import { StarRating } from "@/components/ui/star-rating";
import { cn } from "@/lib/cn";
import { formatNumber, toPersianDigits } from "@/lib/format";
import { strings } from "@/lib/strings";
import { distributionRows } from "@/features/reviews/lib/distribution";
import type { RatingSummary as Summary } from "@/features/reviews/schemas";

interface RatingSummaryProps {
  summary: Summary;
  /** Star level currently filtering the list, if any. */
  activeRating: number | null;
  onSelectRating: (rating: number | null) => void;
}

/** Average score, star distribution (each bar filters the list) and recommendation share. */
export function RatingSummary({ summary, activeRating, onSelectRating }: RatingSummaryProps) {
  return (
    <div className="flex flex-col gap-5 rounded-card border border-border bg-surface-raised p-5 sm:flex-row sm:items-center sm:gap-8">
      <div className="flex flex-col items-center gap-1 sm:min-w-36">
        <b className="text-4xl font-black">{toPersianDigits(summary.average.toFixed(1))}</b>
        <StarRating value={summary.average} size="size-5" />
        <span className="text-xs text-fg-muted">{formatNumber(summary.count)} {strings.reviewsCount}</span>
      </div>
      <ul className="flex flex-1 flex-col gap-1.5">
        {distributionRows(summary).map((row) => (
          <li key={row.stars}>
            <button
              type="button"
              aria-pressed={activeRating === row.stars}
              disabled={row.count === 0}
              onClick={() => onSelectRating(activeRating === row.stars ? null : row.stars)}
              className={cn("transition-smooth flex min-h-7 w-full items-center gap-3 rounded-lg px-2 text-xs disabled:opacity-50", activeRating === row.stars && "bg-primary-soft")}
            >
              <span className="w-12 shrink-0 text-start">{formatNumber(row.stars)} {strings.stars}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-sunken">
                <span className="block h-full origin-right rounded-full bg-warning" style={{ width: `${row.percent}%` }} />
              </span>
              <span className="w-8 shrink-0 text-end text-fg-muted">{formatNumber(row.count)}</span>
            </button>
          </li>
        ))}
      </ul>
      {summary.recommend_percent !== null && (
        <p className="flex items-center gap-2 text-sm sm:max-w-44">
          <ThumbsUp className="size-5 shrink-0 text-success" aria-hidden />
          <span><b>{formatNumber(summary.recommend_percent)}٪</b> {strings.recommendPercent}</span>
        </p>
      )}
    </div>
  );
}
