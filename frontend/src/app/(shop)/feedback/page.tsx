import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { FeedbackPageContent } from "@/features/feedback/components/feedback-page-content";
import { ogCard } from "@/lib/og/cards";
import { socialMetadata } from "@/lib/og/metadata";
import { pageAlternates } from "@/lib/seo";
import { strings } from "@/lib/strings";

export const metadata: Metadata = {
  title: strings.feedbackTitle,
  description: strings.feedbackIntro,
  alternates: pageAlternates("/feedback"),
  ...socialMetadata({ title: strings.feedbackTitle, description: strings.feedbackIntro, path: "/feedback", image: ogCard("feedback") }),
};

export default function FeedbackPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Breadcrumbs items={[{ name: strings.feedbackTitle, href: "/feedback" }]} />
      <header className="flex flex-col gap-2">
        <h1 className="text-xl font-black">{strings.feedbackTitle}</h1>
        <p className="text-sm leading-7 text-fg-muted">{strings.feedbackIntro}</p>
      </header>
      <FeedbackPageContent />
    </div>
  );
}
