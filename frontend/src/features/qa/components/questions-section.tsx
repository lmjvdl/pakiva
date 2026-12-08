"use client";

import { MessagesSquare } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { BodyForm } from "@/features/community/components/body-form";
import { EmptyState } from "@/features/community/components/empty-state";
import { LoginPrompt } from "@/features/community/components/login-prompt";
import { ModerationNotice } from "@/features/community/components/moderation-notice";
import { SectionCard } from "@/features/community/components/section-card";
import { usePagedList } from "@/features/community/lib/use-paged-list";
import { usePrivateData } from "@/features/community/lib/private-data";
import { voteResultSchema } from "@/features/community/schemas";
import { notify, requestJson } from "@/lib/api/client";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import { QuestionItem } from "@/features/qa/components/question-item";
import { MAX_QUESTION_LENGTH, myQnaSchema, questionFormSchema, questionSchema, type Question } from "@/features/qa/schemas";

const PAGE_SIZE = 5;

interface QuestionsSectionProps {
  slug: string;
  initial: { results: Question[]; count: number };
}

/** Product-page Q&A: ask a question, read and give answers, vote on helpful answers. */
export function QuestionsSection({ slug, initial }: QuestionsSectionProps) {
  const path = `/qa/products/${encodeURIComponent(slug)}/`;
  const list = usePagedList(path, questionSchema, initial, PAGE_SIZE);
  const { state, reload } = usePrivateData(`${path}mine/`, myQnaSchema);
  const [votes, setVotes] = useState<Record<number, { voted: boolean; count: number }>>({});
  const signedIn = state.status === "ready";
  const serverVoted = state.status === "ready" ? state.data.voted_ids : [];

  const toggle = async (answerId: number) => {
    const voted = votes[answerId]?.voted ?? serverVoted.includes(answerId);
    const result = await requestJson({ method: "POST", path: `/qa/answers/${answerId}/vote/`, body: { helpful: !voted }, schema: voteResultSchema });
    if (!result.ok) return notify(result);
    setVotes((current) => ({ ...current, [answerId]: { voted: result.data.helpful, count: result.data.helpful_count } }));
  };
  const changed = () => { reload(); void list.refresh(); };

  return (
    <SectionCard id="questions" title={strings.questionsTitle} meta={list.count > 0 ? `(${formatNumber(list.count)})` : undefined}>
      <div className="flex flex-col gap-4">
        {state.status === "guest" && <LoginPrompt anchor="questions" />}
        {signedIn && (
          <div className="rounded-card border border-border bg-surface-raised p-4">
            <BodyForm
              schema={questionFormSchema} path={path} label={strings.askQuestion} placeholder={strings.askQuestionPlaceholder}
              submitLabel={strings.askQuestionAction} maxLength={MAX_QUESTION_LENGTH} onDone={changed}
            />
          </div>
        )}
        {state.status === "ready" && state.data.questions.map((question) => (
          <div key={question.id} className="flex flex-col gap-2 rounded-card border border-primary/40 p-3">
            <ModerationNotice status={question.status} statusLabel={question.status_label} reason={question.rejection_reason} />
            <p className="text-sm">{question.body}</p>
          </div>
        ))}
        {list.items.length === 0 ? (
          <EmptyState icon={MessagesSquare}>{strings.noQuestions}</EmptyState>
        ) : (
          <div className="flex flex-col gap-3" aria-busy={list.loading}>
            {list.items.map((question) => (
              <QuestionItem
                key={question.id} question={question} signedIn={signedIn} onAnswered={changed}
                isVoted={(id) => votes[id]?.voted ?? serverVoted.includes(id)}
                countOf={(id, fallback) => votes[id]?.count ?? fallback}
                onToggleHelpful={(id) => void toggle(id)}
              />
            ))}
          </div>
        )}
        {list.hasMore && <Button variant="soft" disabled={list.loading} onClick={() => void list.loadMore()} className="self-center">{strings.loadMore}</Button>}
      </div>
    </SectionCard>
  );
}
