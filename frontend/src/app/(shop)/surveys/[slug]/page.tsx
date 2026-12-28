import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ApiError } from "@/lib/api/server";
import { getSurvey } from "@/features/surveys/api";
import { SurveyRunner } from "@/features/surveys/components/survey-runner";
import { ogCard } from "@/lib/og/cards";
import { socialMetadata } from "@/lib/og/metadata";
import { routeSlug } from "@/lib/route-slug";
import { pageAlternates } from "@/lib/seo";
import { strings } from "@/lib/strings";

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function loadSurvey(slug: string) {
  try {
    return await getSurvey(slug);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const slug = await routeSlug(params);
  const survey = await loadSurvey(slug);
  if (!survey) return {};
  const description = survey.description || strings.surveysIntro;
  const path = `/surveys/${slug}`;
  return { title: survey.title, description, alternates: pageAlternates(path), ...socialMetadata({ title: survey.title, description, path, image: ogCard("surveys") }) };
}

export default async function SurveyPage({ params }: PageProps) {
  const slug = await routeSlug(params);
  const survey = await loadSurvey(slug);
  if (!survey) notFound();
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Breadcrumbs items={[{ name: strings.surveysTitle, href: "/surveys" }, { name: survey.title, href: `/surveys/${slug}` }]} />
      <header className="flex flex-col gap-2">
        <h1 className="text-xl leading-9 font-black">{survey.title}</h1>
        {survey.description && <p className="text-sm leading-7 text-fg-muted">{survey.description}</p>}
      </header>
      <div className="rounded-card border border-border bg-surface-raised p-4 sm:p-6">
        <SurveyRunner survey={survey} />
      </div>
    </div>
  );
}
