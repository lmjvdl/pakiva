export interface LegalSection {
  /** URL fragment used by the table of contents. */
  id: string;
  title: string;
  paragraphs?: string[];
  items?: string[];
}

export interface LegalDocument {
  slug: "terms" | "privacy" | "shipping" | "payment-methods";
  title: string;
  /** Short summary shown under the title and used as the meta description. */
  summary: string;
  sections: LegalSection[];
}
