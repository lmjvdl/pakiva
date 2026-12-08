import { BadgeCheck, Store } from "lucide-react";

import { HelpfulButton } from "@/features/community/components/helpful-button";
import { formatDay } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { Answer } from "@/features/qa/schemas";

interface AnswerItemProps {
  answer: Answer;
  voted: boolean;
  helpfulCount: number;
  canVote: boolean;
  onToggleHelpful: () => void;
}

/** One published answer; the store's official answer is highlighted. */
export function AnswerItem({ answer, voted, helpfulCount, canVote, onToggleHelpful }: AnswerItemProps) {
  return (
    <li className={answer.is_staff ? "rounded-xl bg-primary-soft p-3" : "rounded-xl bg-surface-sunken p-3"}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
        {answer.is_staff && <Store className="size-4 text-primary-ink" aria-hidden />}
        <b className="text-fg">{answer.is_staff ? strings.officialAnswer : answer.author_name}</b>
        {answer.is_buyer && <span className="inline-flex items-center gap-1 text-success"><BadgeCheck className="size-4" aria-hidden />{strings.buyerBadge}</span>}
        <time dateTime={answer.created_at} className="ms-auto">{formatDay(answer.created_at)}</time>
      </div>
      <p className="text-sm leading-7 whitespace-pre-line">{answer.body}</p>
      {!answer.is_staff && (
        <div className="mt-2 flex justify-end">
          <HelpfulButton count={helpfulCount} voted={voted} disabled={!canVote} onToggle={onToggleHelpful} />
        </div>
      )}
    </li>
  );
}
