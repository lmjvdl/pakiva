import { BadgeCheck, Check, Minus, Store } from "lucide-react";

import { StarRating } from "@/components/ui/star-rating";
import { HelpfulButton } from "@/features/community/components/helpful-button";
import { formatDay } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { Review } from "@/features/reviews/schemas";

function PointList({ items, kind }: { items: string[]; kind: "pro" | "con" }) {
  if (items.length === 0) return null;
  const Icon = kind === "pro" ? Check : Minus;
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-1.5">
          <Icon className={kind === "pro" ? "mt-1 size-4 shrink-0 text-success" : "mt-1 size-4 shrink-0 text-danger"} aria-hidden />
          {item}
        </li>
      ))}
    </ul>
  );
}

interface ReviewCardProps {
  review: Review;
  voted: boolean;
  helpfulCount: number;
  canVote: boolean;
  onToggleHelpful: () => void;
}

/** One published review: score, text, pros/cons, store reply and the helpful vote. */
export function ReviewCard({ review, voted, helpfulCount, canVote, onToggleHelpful }: ReviewCardProps) {
  return (
    <article className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-muted">
        <StarRating value={review.rating} />
        <b className="text-sm text-fg">{review.author_name}</b>
        {review.is_verified_purchase && (
          <span className="inline-flex items-center gap-1 text-success"><BadgeCheck className="size-4" aria-hidden />{strings.verifiedBuyer}</span>
        )}
        <time dateTime={review.created_at} className="ms-auto">{formatDay(review.created_at)}</time>
      </header>
      {review.title && <h3 className="font-bold">{review.title}</h3>}
      {review.body && <p className="text-sm leading-7 whitespace-pre-line">{review.body}</p>}
      {(review.pros.length > 0 || review.cons.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          <PointList items={review.pros} kind="pro" />
          <PointList items={review.cons} kind="con" />
        </div>
      )}
      {review.recommend !== null && (
        <p className={review.recommend ? "text-sm font-medium text-success" : "text-sm font-medium text-danger"}>
          {review.recommend ? strings.recommendYes : strings.recommendNo}
        </p>
      )}
      {review.admin_reply && (
        <div className="rounded-xl bg-primary-soft p-3 text-sm">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-primary-ink"><Store className="size-4" aria-hidden />{strings.storeReply}</p>
          <p className="leading-7 whitespace-pre-line">{review.admin_reply}</p>
        </div>
      )}
      <footer className="flex items-center justify-end">
        <HelpfulButton count={helpfulCount} voted={voted} disabled={!canVote} onToggle={onToggleHelpful} />
      </footer>
    </article>
  );
}
