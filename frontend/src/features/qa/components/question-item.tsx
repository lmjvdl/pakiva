"use client";

import { CircleHelp } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { BodyForm } from "@/features/community/components/body-form";
import { formatDay, formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import { AnswerItem } from "@/features/qa/components/answer-item";
import { answerFormSchema, MAX_ANSWER_LENGTH, type Question } from "@/features/qa/schemas";

interface QuestionItemProps {
  question: Question;
  signedIn: boolean;
  isVoted: (answerId: number) => boolean;
  countOf: (answerId: number, fallback: number) => number;
  onToggleHelpful: (answerId: number) => void;
  onAnswered: () => void;
}

/** A published question with its answers and an inline answer form for signed-in visitors. */
export function QuestionItem({ question, signedIn, isVoted, countOf, onToggleHelpful, onAnswered }: QuestionItemProps) {
  const [answering, setAnswering] = useState(false);
  return (
    <article className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4">
      <header className="flex items-start gap-2">
        <CircleHelp className="mt-1 size-5 shrink-0 text-primary-ink" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-7 font-medium whitespace-pre-line">{question.body}</p>
          <p className="text-xs text-fg-muted">{question.author_name} · {formatDay(question.created_at)} · {formatNumber(question.answers_total)} {strings.answersCount}</p>
        </div>
      </header>
      {question.answers.length > 0 ? (
        <ul className="flex flex-col gap-2 ps-7">
          {question.answers.map((answer) => (
            <AnswerItem key={answer.id} answer={answer} canVote={signedIn} voted={isVoted(answer.id)} helpfulCount={countOf(answer.id, answer.helpful_count)} onToggleHelpful={() => onToggleHelpful(answer.id)} />
          ))}
        </ul>
      ) : (
        <p className="ps-7 text-xs text-fg-muted">{strings.noAnswerYet}</p>
      )}
      {signedIn && (
        <div className="ps-7">
          {answering ? (
            <BodyForm
              schema={answerFormSchema} path={`/qa/questions/${question.id}/answers/`} label={strings.answerThis} placeholder={strings.answerPlaceholder}
              submitLabel={strings.answerAction} maxLength={MAX_ANSWER_LENGTH} onDone={() => { setAnswering(false); onAnswered(); }} onCancel={() => setAnswering(false)}
            />
          ) : (
            <Button variant="soft" onClick={() => setAnswering(true)}>{strings.answerThis}</Button>
          )}
        </div>
      )}
    </article>
  );
}
