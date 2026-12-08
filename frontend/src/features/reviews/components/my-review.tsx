"use client";

import { Pencil, PenLine, Trash2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { LoginPrompt } from "@/features/community/components/login-prompt";
import { ModerationNotice } from "@/features/community/components/moderation-notice";
import type { PrivateState } from "@/features/community/lib/private-data";
import { notify, requestJson } from "@/lib/api/client";
import { strings } from "@/lib/strings";
import { ReviewCard } from "@/features/reviews/components/review-card";
import { ReviewForm } from "@/features/reviews/components/review-form";
import type { myReviewSchema } from "@/features/reviews/schemas";

type Mine = z.infer<typeof myReviewSchema>;

interface MyReviewProps {
  slug: string;
  state: PrivateState<Mine>;
  onChanged: () => void;
}

/** The visitor's own review (with its moderation state) or the entry point to write one. */
export function MyReview({ slug, state, onChanged }: MyReviewProps) {
  const [editing, setEditing] = useState(false);
  if (state.status === "loading") return null;
  if (state.status === "guest") return <LoginPrompt anchor="reviews" />;
  if (state.status === "error") return null;

  const review = state.data.review;
  const done = () => { setEditing(false); onChanged(); };

  if (editing || !review) {
    return editing ? (
      <ReviewForm slug={slug} existing={review ?? undefined} onDone={done} onCancel={() => setEditing(false)} />
    ) : (
      <Button onClick={() => setEditing(true)} className="self-start"><PenLine className="size-4" aria-hidden />{strings.writeReview}</Button>
    );
  }

  const remove = async () => {
    const result = await requestJson({ method: "DELETE", path: `/reviews/${review.id}/`, schema: z.null() });
    notify(result);
    if (result.ok) onChanged();
  };

  return (
    <div className="flex flex-col gap-2 rounded-card border border-primary/40 p-2">
      <p className="px-2 pt-1 text-xs font-bold text-primary-ink">{strings.yourReview}</p>
      <ModerationNotice status={review.status} statusLabel={review.status_label} reason={review.rejection_reason} />
      <ReviewCard review={review} voted={false} helpfulCount={review.helpful_count} canVote={false} onToggleHelpful={() => undefined} />
      <div className="flex gap-2 px-2 pb-2">
        <Button variant="soft" onClick={() => setEditing(true)}><Pencil className="size-4" aria-hidden />{strings.edit}</Button>
        <Button variant="ghost" onClick={remove}><Trash2 className="size-4" aria-hidden />{strings.remove}</Button>
      </div>
    </div>
  );
}
