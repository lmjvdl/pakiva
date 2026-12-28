// @vitest-environment node
import { existsSync } from "node:fs";

import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

import { articleOgImage, categoryOgCard, OG_SIZE, ogCard, productOgImage, type OgCard } from "./cards";
import categoryCards from "./category-cards.json";
import { composeOgImage } from "./compose";

vi.mock("server-only", () => ({}));

const pages: Record<OgCard, true> = {
  default: true, products: true, amazing: true, categories: true, brands: true, articles: true, contact: true, shipping: true,
  "payment-methods": true, "return-policy": true, privacy: true, terms: true, feedback: true, surveys: true,
};
const files = [...(Object.keys(pages) as OgCard[]).map(ogCard), ...categoryCards.map((slug) => `/og/category/${slug}.jpg`), "/og/frame-product.jpg", "/og/frame-article.jpg"];

describe("Open Graph cards", () => {
  it.each(files)("%s exists in the share size and stays light", async (file) => {
    expect(existsSync(`public${file}`)).toBe(true);
    const { width, height, format, size } = await sharp(await sharp(`public${file}`).toBuffer()).metadata();
    expect({ width, height, format }).toEqual({ ...OG_SIZE, format: "jpeg" });
    expect(size).toBeLessThan(300_000);
  });

  it("falls back from a new subcategory to its parent, then to the products card", () => {
    const parent = categoryCards[0] ?? "";
    expect(categoryOgCard([{ slug: parent }, { slug: "brand-new" }])).toBe(`/og/category/${parent}.jpg`);
    expect(categoryOgCard([{ slug: "brand-new" }])).toBe("/og/products.jpg");
  });

  it("encodes Persian slugs", () => {
    expect(productOgImage("گوشی")).toBe(`/og/product/${encodeURIComponent("گوشی")}`);
    expect(articleOgImage("a b")).toBe("/og/article/a%20b");
  });

  it("frames a picture of any size and format at the share size", async () => {
    const webp = await sharp({ create: { width: 500, height: 900, channels: 3, background: "teal" } }).webp().toBuffer();
    const { width, height, format } = await sharp(await composeOgImage("frame-product", new Uint8Array(webp).buffer)).metadata();
    expect({ width, height, format }).toEqual({ ...OG_SIZE, format: "jpeg" });
  });
});
