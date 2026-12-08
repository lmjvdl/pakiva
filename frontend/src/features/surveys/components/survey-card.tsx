import { ChevronLeft, ClipboardList, Users } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { SurveyListItem } from "@/features/surveys/schemas";

/** Survey teaser for the list page: state, participants and a call to action. */
export function SurveyCard({ survey }: { survey: SurveyListItem }) {
  const open = survey.state === "open";
  return (
    <Link href={`/surveys/${survey.slug}`} className="transition-smooth group flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-5 hover:shadow-card">
      <div className="flex items-center justify-between gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-primary-soft text-primary-ink"><ClipboardList className="size-6" aria-hidden /></span>
        <span className={cn("rounded-full px-3 py-1 text-xs font-medium", open ? "bg-success/20" : "bg-surface-sunken text-fg-muted")}>
          {open ? strings.surveyOpen : strings.surveyEnded}
        </span>
      </div>
      <h2 className="text-base leading-7 font-black">{survey.title}</h2>
      {survey.description && <p className="line-clamp-2 text-sm leading-7 text-fg-muted">{survey.description}</p>}
      <div className="mt-auto flex items-center justify-between pt-2 text-xs text-fg-muted">
        <span className="flex items-center gap-1.5"><Users className="size-4" aria-hidden />{formatNumber(survey.responses_total)} {strings.surveyParticipants}</span>
        <span className="flex items-center gap-1 font-bold text-primary-ink">
          {open ? strings.surveyParticipate : strings.surveyResults}
          <ChevronLeft className="transition-smooth size-4 group-hover:-translate-x-0.5" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
