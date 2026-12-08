"use client";

import { MessageCircle } from "lucide-react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { BodyForm } from "@/features/community/components/body-form";
import { EmptyState } from "@/features/community/components/empty-state";
import { LoginPrompt } from "@/features/community/components/login-prompt";
import { ModerationNotice } from "@/features/community/components/moderation-notice";
import { SectionCard } from "@/features/community/components/section-card";
import { usePrivateData } from "@/features/community/lib/private-data";
import { usePagedList } from "@/features/community/lib/use-paged-list";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import { CommentThread } from "@/features/comments/components/comment-thread";
import { commentFormSchema, commentSchema, MAX_COMMENT_LENGTH, ownCommentSchema, type ArticleComment } from "@/features/comments/schemas";

const PAGE_SIZE = 10;
const mineSchema = z.array(ownCommentSchema);

interface CommentsSectionProps {
  slug: string;
  initial: { results: ArticleComment[]; count: number };
}

/** Reader comments under an article: threaded replies, moderation notices for the author's own pending comments. */
export function CommentsSection({ slug, initial }: CommentsSectionProps) {
  const path = `/comments/articles/${encodeURIComponent(slug)}/`;
  const list = usePagedList(path, commentSchema, initial, PAGE_SIZE);
  const { state, reload } = usePrivateData(`${path}mine/`, mineSchema);
  const signedIn = state.status === "ready";
  const posted = () => { reload(); void list.refresh(); };

  return (
    <SectionCard id="comments" title={strings.commentsTitle} meta={list.count > 0 ? `(${formatNumber(list.count)})` : undefined}>
      <div className="flex flex-col gap-5">
        {state.status === "guest" && <LoginPrompt anchor="comments" />}
        {signedIn && (
          <div className="rounded-card border border-border bg-surface-raised p-4">
            <BodyForm schema={commentFormSchema} path={path} label={strings.writeComment} placeholder={strings.commentPlaceholder} submitLabel={strings.commentAction} maxLength={MAX_COMMENT_LENGTH} rows={4} onDone={posted} />
          </div>
        )}
        {state.status === "ready" && state.data.map((comment) => (
          <div key={comment.id} className="flex flex-col gap-2 rounded-card border border-primary/40 p-3">
            <ModerationNotice status={comment.status} statusLabel={comment.status_label} reason={comment.rejection_reason} />
            <p className="text-sm">{comment.body}</p>
          </div>
        ))}
        {list.items.length === 0 ? (
          <EmptyState icon={MessageCircle}>{strings.noComments}</EmptyState>
        ) : (
          <ul className="flex flex-col gap-5" aria-busy={list.loading}>
            {list.items.map((comment) => <CommentThread key={comment.id} comment={comment} slug={slug} signedIn={signedIn} onPosted={posted} />)}
          </ul>
        )}
        {list.hasMore && <Button variant="soft" disabled={list.loading} onClick={() => void list.loadMore()} className="self-center">{strings.loadMore}</Button>}
      </div>
    </SectionCard>
  );
}
