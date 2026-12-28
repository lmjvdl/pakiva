import { describe, expect, it } from "vitest";

import type { ProductDetail } from "@/features/catalog/schemas";

import { listingMetadata, listingPage, navigationJsonLd, productJsonLd, ratingJsonLd } from "./seo";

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

describe("listing pagination metadata", () => {
  it("makes page 2+ self-canonical with a unique title", () => {
    const meta = listingMetadata("لوازم", "توضیح", "/products", "/og/products.jpg", false, 3);
    expect(meta.alternates?.canonical).toBe("/products?page=3");
    expect(meta.title).toBe("لوازم - صفحه ۳");
    expect(meta.robots).toBeUndefined();
  });

  it("carries the share picture, which the layout's one never reaches", () => {
    const meta = listingMetadata("لوازم", "توضیح", "/products", "/og/products.jpg");
    expect(meta.openGraph).toMatchObject({ title: "لوازم", url: "/products", locale: "fa_IR", images: [{ url: "/og/products.jpg", width: 1200, height: 630 }] });
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", images: [{ url: "/og/products.jpg" }] });
  });

  it("keeps page 1 on the bare path", () => {
    const meta = listingMetadata("لوازم", "توضیح", "/products", "/og/products.jpg", false, 1);
    expect(meta.alternates?.canonical).toBe("/products");
    expect(meta.title).toBe("لوازم");
  });

  it("noindexes filtered views and points them at the base listing", () => {
    const meta = listingMetadata("لوازم", "توضیح", "/products", "/og/products.jpg", true, 2);
    expect(meta.alternates?.canonical).toBe("/products");
    expect(meta.robots).toEqual({ index: false, follow: true });
  });

  it("parses the page query safely", () => {
    expect(listingPage(undefined)).toBe(1);
    expect(listingPage("abc")).toBe(1);
    expect(listingPage("-2")).toBe(1);
    expect(listingPage("1.5")).toBe(1);
    expect(listingPage("4")).toBe(4);
  });
});
