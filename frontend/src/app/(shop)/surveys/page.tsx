import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { SurveyCard } from "@/features/surveys/components/survey-card";
import { getSurveys } from "@/features/surveys/api";
import { ogCard } from "@/lib/og/cards";
import { socialMetadata } from "@/lib/og/metadata";
import { pageAlternates } from "@/lib/seo";
import { strings } from "@/lib/strings";

export const metadata: Metadata = {
  title: strings.surveysTitle,
  description: strings.surveysIntro,
  alternates: pageAlternates("/surveys"),
  ...socialMetadata({ title: strings.surveysTitle, description: strings.surveysIntro, path: "/surveys", image: ogCard("surveys") }),
};

export default async function SurveysPage() {
  const surveys = await getSurveys().catch(() => []);
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ name: strings.surveysTitle, href: "/surveys" }]} />
      <header className="flex flex-col gap-2">
        <h1 className="text-xl font-black">{strings.surveysTitle}</h1>
        <p className="max-w-2xl text-sm leading-7 text-fg-muted">{strings.surveysIntro}</p>
      </header>
      {surveys.length === 0 ? (
        <p className="text-fg-muted">{strings.surveyNone}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {surveys.map((survey) => <SurveyCard key={survey.id} survey={survey} />)}
        </div>
      )}
    </div>
  );
}
