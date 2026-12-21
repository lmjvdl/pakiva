import type { Metadata } from "next";

import { termsDocument } from "@/features/legal/content";
import { LegalPage } from "@/features/legal/components/legal-page";
import { listingMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return listingMetadata(termsDocument.title, termsDocument.summary, "/terms", false);
}

export default function Page() {
  return <LegalPage document={termsDocument} />;
}
