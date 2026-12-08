import { describe, expect, it } from "vitest";

import { navigationJsonLd, ratingJsonLd } from "./seo";

it("lists the main sections as navigation elements with absolute URLs", () => {
  const data = navigationJsonLd([{ name: "یخچال", slug: "fridge" }]) as { itemListElement: { name: string; url: string; position: number }[] };
  const names = data.itemListElement.map((item) => item.name);
  expect(names).toEqual(["همه‌ی محصولات", "پیشنهادهای شگفت‌انگیز", "یخچال", "مقالات"]);
  expect(data.itemListElement.every((item) => item.url.startsWith("http"))).toBe(true);
  expect(data.itemListElement.map((item) => item.position)).toEqual([1, 2, 3, 4]);
});

describe("ratingJsonLd", () => {
  it("emits nothing without approved reviews (no empty or fake markup)", () => {
    expect(ratingJsonLd(null)).toEqual({});
    expect(ratingJsonLd({ average: 0, count: 0, reviews: [] })).toEqual({});
  });
  it("emits aggregateRating and review items", () => {
    const data = ratingJsonLd({ average: 4.5, count: 2, reviews: [{ author_name: "سارا م.", rating: 5, title: "عالی", body: "", created_at: "2026-01-01T00:00:00Z" }] });
    expect(data.aggregateRating).toMatchObject({ ratingValue: 4.5, reviewCount: 2, bestRating: 5 });
    expect(data.review).toHaveLength(1);
  });
});
