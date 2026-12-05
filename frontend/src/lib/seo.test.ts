import { expect, it } from "vitest";

import { navigationJsonLd } from "./seo";

it("lists the main sections as navigation elements with absolute URLs", () => {
  const data = navigationJsonLd([{ name: "یخچال", slug: "fridge" }]) as { itemListElement: { name: string; url: string; position: number }[] };
  const names = data.itemListElement.map((item) => item.name);
  expect(names).toEqual(["همه‌ی محصولات", "پیشنهادهای شگفت‌انگیز", "یخچال", "مقالات"]);
  expect(data.itemListElement.every((item) => item.url.startsWith("http"))).toBe(true);
  expect(data.itemListElement.map((item) => item.position)).toEqual([1, 2, 3, 4]);
});
