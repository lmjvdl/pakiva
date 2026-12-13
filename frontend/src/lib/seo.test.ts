import { describe, expect, it } from "vitest";

import type { ProductDetail } from "@/features/catalog/schemas";

import { navigationJsonLd, productJsonLd, ratingJsonLd } from "./seo";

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

describe("productJsonLd", () => {
  it("reports the Toman price as IRR (ISO 4217 has no Toman) so crawlers read the right amount", () => {
    const product = {
      title: "یخچال", sku: "FR-1", slug: "fr-1", short_description: "", description: "", images: [], brand: { name: "برند" },
      final_price: 125_000, in_stock: true, discount_ends_at: null, is_returnable: false,
    } as unknown as ProductDetail;
    const offers = productJsonLd(product).offers as { priceCurrency: string; price: number };
    expect(offers).toMatchObject({ priceCurrency: "IRR", price: 1_250_000 });
  });
});
