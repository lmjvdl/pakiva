import { describe, expect, it } from "vitest";

import { legalDocuments } from "./content";

describe("legal documents", () => {
  it("covers the four policies an e-Namad review looks for, each with its own slug", () => {
    expect(legalDocuments.map((doc) => doc.slug)).toEqual(["terms", "privacy", "shipping", "payment-methods"]);
  });

  it("gives every section a unique anchor and some content", () => {
    for (const doc of legalDocuments) {
      const ids = doc.sections.map((section) => section.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const section of doc.sections) {
        expect((section.paragraphs?.length ?? 0) + (section.items?.length ?? 0)).toBeGreaterThan(0);
      }
    }
  });
});
