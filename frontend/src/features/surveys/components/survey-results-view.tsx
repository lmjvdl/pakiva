import { StarRating } from "@/components/ui/star-rating";
import { formatNumber, toPersianDigits } from "@/lib/format";
import { strings } from "@/lib/strings";
import { distributionRows } from "@/features/reviews/lib/distribution";
import type { QuestionResult, SurveyResults } from "@/features/surveys/schemas";

function Bar({ label, percent, count }: { label: string; percent: number; count: number }) {
  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="shrink-0 text-xs text-fg-muted">{formatNumber(percent)}٪ ({formatNumber(count)})</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-surface-sunken">
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
    </li>
  );
}

function ResultBody({ result }: { result: QuestionResult }) {
  if (result.kind === "rating") {
    return (
      <div className="flex flex-col gap-3">
        <p className="flex items-center gap-3 text-sm">
          <StarRating value={result.average} size="size-5" />
          <b>{toPersianDigits(result.average.toFixed(1))}</b>
          <span className="text-xs text-fg-muted">{strings.surveyAverage}</span>
        </p>
        <ul className="flex flex-col gap-2">
          {distributionRows({ count: result.respondents, distribution: result.distribution }).map((row) => (
            <Bar key={row.stars} label={`${formatNumber(row.stars)} ${strings.stars}`} percent={row.percent} count={row.count} />
          ))}
        </ul>
      </div>
    );
  }
  if (result.kind === "text") return <p className="text-sm text-fg-muted">{formatNumber(result.respondents)} {strings.surveyTextAnswers}</p>;
  return <ul className="flex flex-col gap-2.5">{result.options.map((o) => <Bar key={o.id} label={o.text} percent={o.percent} count={o.count} />)}</ul>;
}

/** Aggregated results of a survey, one block per question. */
export function SurveyResultsView({ results }: { results: SurveyResults }) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-fg-muted">{formatNumber(results.responses_total)} {strings.surveyParticipants}</p>
      {results.questions.map((result) => (
        <section key={result.id} className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4">
          <h3 className="text-sm font-bold leading-7">{result.text}</h3>
          <ResultBody result={result} />
        </section>
      ))}
    </div>
  );
}
