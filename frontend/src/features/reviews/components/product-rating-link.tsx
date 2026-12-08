import { MessageSquareText } from "lucide-react";

import { StarRating } from "@/components/ui/star-rating";
import { formatNumber, toPersianDigits } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { RatingSummary } from "@/features/reviews/schemas";

/** Compact rating line under the product title that jumps to the reviews section. */
export function ProductRatingLink({ summary }: { summary: RatingSummary }) {
  return (
    <a href="#reviews" className="transition-smooth flex w-fit items-center gap-2 rounded-full text-sm hover:text-primary-ink">
      {summary.count > 0 ? (
        <>
          <StarRating value={summary.average} />
          <b>{toPersianDigits(summary.average.toFixed(1))}</b>
          <span className="text-fg-muted">({formatNumber(summary.count)} {strings.reviewsCount})</span>
        </>
      ) : (
        <span className="flex items-center gap-1.5 text-fg-muted"><MessageSquareText className="size-4" aria-hidden />{strings.writeReview}</span>
      )}
    </a>
  );
}
