"use client";

import { Reply } from "lucide-react";
import { useState } from "react";

import { BodyForm } from "@/features/community/components/body-form";
import { strings } from "@/lib/strings";
import { CommentBubble } from "@/features/comments/components/comment-item";
import { commentFormSchema, MAX_COMMENT_LENGTH, type ArticleComment } from "@/features/comments/schemas";

interface CommentThreadProps {
  comment: ArticleComment;
  slug: string;
  signedIn: boolean;
  onPosted: () => void;
}

/** A top-level comment, its replies and (for signed-in readers) an inline reply form. */
export function CommentThread({ comment, slug, signedIn, onPosted }: CommentThreadProps) {
  const [replying, setReplying] = useState(false);
  return (
    <li className="flex flex-col gap-3">
      <CommentBubble comment={comment} />
      {comment.replies.length > 0 && (
        <ul className="flex flex-col gap-3 ps-6 sm:ps-12">
          {comment.replies.map((reply) => <li key={reply.id}><CommentBubble comment={reply} /></li>)}
        </ul>
      )}
      {signedIn && (
        <div className="ps-6 sm:ps-12">
          {replying ? (
            <BodyForm
              schema={commentFormSchema} path={`/comments/articles/${encodeURIComponent(slug)}/`} extra={{ parent: comment.id }}
              label={`${strings.replyingTo} ${comment.author_name}`} placeholder={strings.commentPlaceholder} submitLabel={strings.commentAction}
              maxLength={MAX_COMMENT_LENGTH} onDone={() => { setReplying(false); onPosted(); }} onCancel={() => setReplying(false)}
            />
          ) : (
            <button type="button" onClick={() => setReplying(true)} className="transition-smooth inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs text-fg-muted hover:bg-surface-sunken hover:text-fg">
              <Reply className="size-4" aria-hidden />{strings.reply}
            </button>
          )}
        </div>
      )}
    </li>
  );
}
