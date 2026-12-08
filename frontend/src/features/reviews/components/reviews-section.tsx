"use client";

import { MessageSquareText } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/features/community/components/chip-group";
import { EmptyState } from "@/features/community/components/empty-state";
import { SectionCard } from "@/features/community/components/section-card";
import { usePrivateData } from "@/features/community/lib/private-data";
import { voteResultSchema } from "@/features/community/schemas";
import { notify, requestJson } from "@/lib/api/client";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import { MyReview } from "@/features/reviews/components/my-review";
import { RatingSummary } from "@/features/reviews/components/rating-summary";
import { ReviewCard } from "@/features/reviews/components/review-card";
import { useReviewList, type ReviewSort } from "@/features/reviews/lib/use-review-list";
import { myReviewSchema, type RatingSummary as Summary, type Review } from "@/features/reviews/schemas";

const sortOptions = [
  { value: "newest", label: strings.reviewSortNewest },
  { value: "helpful", label: strings.reviewSortHelpful },
  { value: "highest", label: strings.reviewSortHighest },
  { value: "lowest", label: strings.reviewSortLowest },
] as const satisfies readonly { value: ReviewSort; label: string }[];

interface ReviewsSectionProps {
  slug: string;
  summary: Summary;
  initial: { results: Review[]; count: number };
}

/** Product-page reviews: summary, own review/form, sortable and filterable list with helpful votes. */
export function ReviewsSection({ slug, summary, initial }: ReviewsSectionProps) {
  const list = useReviewList(slug, initial);
  const { state, reload } = usePrivateData(`/reviews/products/${encodeURIComponent(slug)}/mine/`, myReviewSchema);
  const [votes, setVotes] = useState<Record<number, { voted: boolean; count: number }>>({});
  const serverVoted = state.status === "ready" ? state.data.voted_ids : [];

  const toggle = async (review: Review) => {
    const voted = votes[review.id]?.voted ?? serverVoted.includes(review.id);
    const result = await requestJson({ method: "POST", path: `/reviews/${review.id}/vote/`, body: { helpful: !voted }, schema: voteResultSchema });
    if (!result.ok) return notify(result);
    setVotes((current) => ({ ...current, [review.id]: { voted: result.data.helpful, count: result.data.helpful_count } }));
  };

  return (
    <SectionCard id="reviews" title={strings.reviewsTitle} meta={summary.count > 0 ? `(${formatNumber(summary.count)})` : undefined}>
      <div className="flex flex-col gap-5">
        {summary.count > 0 && <RatingSummary summary={summary} activeRating={list.rating} onSelectRating={list.setRating} />}
        <MyReview slug={slug} state={state} onChanged={reload} />
        {summary.count === 0 ? (
          <EmptyState icon={MessageSquareText}>{strings.noReviews}</EmptyState>
        ) : (
          <>
            <ChipGroup label={strings.sortLabel} value={list.sort} options={sortOptions} onChange={list.setSort} />
            {list.items.length === 0 && <p className="text-sm text-fg-muted">{strings.noReviewsForFilter}</p>}
            <div className="flex flex-col gap-3" aria-busy={list.loading}>
              {list.items.map((review) => (
                <ReviewCard
                  key={review.id} review={review} canVote={state.status === "ready"}
                  voted={votes[review.id]?.voted ?? serverVoted.includes(review.id)}
                  helpfulCount={votes[review.id]?.count ?? review.helpful_count}
                  onToggleHelpful={() => void toggle(review)}
                />
              ))}
            </div>
            {list.hasMore && <Button variant="soft" disabled={list.loading} onClick={() => void list.loadMore()} className="self-center">{strings.loadMore}</Button>}
          </>
        )}
      </div>
    </SectionCard>
  );
}
