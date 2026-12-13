import type { Metadata } from "next";

import { paymentDocument } from "@/features/legal/content";
import { LegalPage } from "@/features/legal/components/legal-page";
import { listingMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return listingMetadata(paymentDocument.title, paymentDocument.summary, "/payment-methods", false);
}

export default function Page() {
  return <LegalPage document={paymentDocument} />;
}
