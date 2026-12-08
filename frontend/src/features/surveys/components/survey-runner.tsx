"use client";

import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";

import { LoginPrompt } from "@/features/community/components/login-prompt";
import { usePrivateData } from "@/features/community/lib/private-data";
import { requestJson } from "@/lib/api/client";
import { strings } from "@/lib/strings";
import { SurveyForm } from "@/features/surveys/components/survey-form";
import { SurveyResultsView } from "@/features/surveys/components/survey-results-view";
import { respondedSchema, surveyResultsSchema, type SurveyDetail, type SurveyResults } from "@/features/surveys/schemas";

/** Everything a visitor can do on one survey: sign in, answer once, then see results (when the survey allows). */
export function SurveyRunner({ survey }: { survey: SurveyDetail }) {
  const slug = encodeURIComponent(survey.slug);
  const { state } = usePrivateData(`/surveys/${slug}/mine/`, respondedSchema);
  const [results, setResults] = useState<SurveyResults | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const responded = submitted || (state.status === "ready" && state.data.responded);
  const ended = survey.state === "ended";

  const wantsResults = (ended || responded) && survey.show_results && state.status !== "loading" && results === null;
  useEffect(() => {
    if (!wantsResults) return;
    let active = true;
    void requestJson({ method: "GET", path: `/surveys/${slug}/results/`, schema: surveyResultsSchema }).then((result) => {
      if (active && result.ok) setResults(result.data);
    });
    return () => {
      active = false;
    };
  }, [wantsResults, slug]);

  const showResults = (revealed: SurveyResults | null) => { setSubmitted(true); setResults(revealed); };

  if (state.status === "loading") return <p className="text-sm text-fg-muted" aria-busy>…</p>;
  if (ended || responded) {
    return (
      <div className="flex flex-col gap-5">
        <p className="flex items-center gap-2 rounded-xl bg-success/15 px-4 py-3 text-sm">
          <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />
          {ended ? strings.surveyEndedNote : strings.surveyAlreadyAnswered}
        </p>
        {results ? <SurveyResultsView results={results} /> : !survey.show_results && <p className="text-sm text-fg-muted">{strings.surveyResultsHidden}</p>}
      </div>
    );
  }
  if (state.status === "guest") return <LoginPrompt message={strings.surveyLoginNote} />;
  return <SurveyForm survey={survey} onSubmitted={showResults} />;
}
