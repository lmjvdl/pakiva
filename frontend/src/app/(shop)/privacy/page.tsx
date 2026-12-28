import type { Metadata } from "next";

import { privacyDocument } from "@/features/legal/content";
import { LegalPage } from "@/features/legal/components/legal-page";
import { ogCard } from "@/lib/og/cards";
import { listingMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return listingMetadata(privacyDocument.title, privacyDocument.summary, "/privacy", ogCard("privacy"));
}

export default function Page() {
  return <LegalPage document={privacyDocument} />;
}
