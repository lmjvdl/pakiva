import { StarRating } from "@/components/ui/star-rating";
import { formatNumber, toPersianDigits } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { RatingSummary } from "@/features/reviews/schemas";

/** Compact rating line under the product title that jumps to the reviews section; nothing until there is a rating. */
export function ProductRatingLink({ summary }: { summary: RatingSummary }) {
  if (summary.count === 0) return null;
  return (
    <a href="#reviews" className="transition-smooth flex w-fit items-center gap-2 rounded-full text-sm hover:text-primary-ink">
      <StarRating value={summary.average} />
      <b>{toPersianDigits(summary.average.toFixed(1))}</b>
      <span className="text-fg-muted">({formatNumber(summary.count)} {strings.reviewsCount})</span>
    </a>
  );
}
