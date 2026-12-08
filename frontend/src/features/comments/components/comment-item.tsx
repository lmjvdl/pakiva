import { Store, UserRound } from "lucide-react";

import { cn } from "@/lib/cn";
import { formatDay } from "@/lib/format";
import type { CommentReply } from "@/features/comments/schemas";

/** One comment or reply bubble; staff replies are highlighted. */
export function CommentBubble({ comment }: { comment: CommentReply }) {
  const Icon = comment.is_staff ? Store : UserRound;
  return (
    <div className="flex gap-3">
      <span aria-hidden className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", comment.is_staff ? "bg-primary text-primary-fg" : "bg-surface-sunken text-fg-muted")}>
        <Icon className="size-5" />
      </span>
      <div className={cn("min-w-0 flex-1 rounded-2xl p-3", comment.is_staff ? "bg-primary-soft" : "bg-surface-sunken")}>
        <p className="mb-1 flex items-center justify-between gap-2 text-xs text-fg-muted">
          <b className="text-fg">{comment.author_name}</b>
          <time dateTime={comment.created_at}>{formatDay(comment.created_at)}</time>
        </p>
        <p className="text-sm leading-7 whitespace-pre-line">{comment.body}</p>
      </div>
    </div>
  );
}
