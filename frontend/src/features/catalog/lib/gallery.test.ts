import { describe, expect, it } from "vitest";

import { buildSlides, buildTabs } from "@/features/catalog/lib/gallery";

const image = (id: number, kind: "journal" | "store") => ({ id, image: `/media/${id}.webp`, kind, alt: "", sort_order: 0 });
const buyer = (id: number) => ({ id, image: `/media/b${id}.webp`, caption: "نمای جلو", author_name: "سارا م.", created_at: "2026-01-01T00:00:00Z" });

describe("gallery slides", () => {
  it("orders journal, then store, then buyer photos", () => {
    const slides = buildSlides([image(1, "store"), image(2, "journal")], [buyer(9)], "کتری");
    expect(slides.map((s) => s.group)).toEqual(["journal", "store", "buyer"]);
    expect(slides[2]).toMatchObject({ caption: "نمای جلو", author: "سارا م." });
  });

  it("shows no tabs when only journal photos exist", () => {
    expect(buildTabs(buildSlides([image(1, "journal")], [], "کتری"))).toEqual([]);
  });

  it("lists only the groups that have photos, with their first index", () => {
    const slides = buildSlides([image(1, "journal"), image(2, "journal")], [buyer(1)], "کتری");
    expect(buildTabs(slides)).toEqual([
      { group: "journal", start: 0, count: 2 },
      { group: "buyer", start: 2, count: 1 },
    ]);
  });

  it("shows the tabs for a product that only has store photos next to journal ones", () => {
    const tabs = buildTabs(buildSlides([image(1, "journal"), image(2, "store")], [], "کتری"));
    expect(tabs.map((t) => t.group)).toEqual(["journal", "store"]);
  });
});
