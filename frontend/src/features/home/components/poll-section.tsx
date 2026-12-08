import { ChevronLeft, Vote } from "lucide-react";
import Link from "next/link";

import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import { SurveyRunner } from "@/features/surveys/components/survey-runner";
import type { SurveyDetail } from "@/features/surveys/schemas";

/** Home highlight for the running featured survey: a one-question poll is answered in place, longer ones link out. */
export function PollSection({ survey }: { survey: SurveyDetail }) {
  const inline = survey.questions.length === 1;
  return (
    <section aria-labelledby="home-poll" className="relative flex flex-col gap-4 overflow-hidden rounded-card border border-border bg-surface-raised p-5 sm:p-6">
      <span aria-hidden className="pointer-events-none absolute -end-10 -top-12 size-40 rounded-full bg-accent opacity-10" />
      <div className="relative flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-ink"><Vote className="size-6" aria-hidden /></span>
        <div>
          <p className="text-xs text-fg-muted">{strings.homePollTitle}</p>
          <h2 id="home-poll" className="font-bold leading-7">{survey.title}</h2>
        </div>
      </div>
      {inline ? (
        <div className="relative"><SurveyRunner survey={survey} /></div>
      ) : (
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-fg-muted">{formatNumber(survey.responses_total)} {strings.surveyParticipants}</p>
          <Link href={`/surveys/${survey.slug}`} className="transition-smooth flex min-h-11 items-center gap-1 rounded-full bg-primary px-5 text-sm font-bold text-primary-fg hover:bg-primary-strong">
            {strings.surveyParticipate}
            <ChevronLeft className="size-4" aria-hidden />
          </Link>
        </div>
      )}
    </section>
  );
}
