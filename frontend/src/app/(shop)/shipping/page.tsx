import type { Metadata } from "next";

import { shippingDocument } from "@/features/legal/content";
import { LegalPage } from "@/features/legal/components/legal-page";
import { ogCard } from "@/lib/og/cards";
import { listingMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return listingMetadata(shippingDocument.title, shippingDocument.summary, "/shipping", ogCard("shipping"));
}

export default function Page() {
  return <LegalPage document={shippingDocument} />;
}
