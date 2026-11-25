import { describe, expect, it } from "vitest";

import type { BrandMini, CategoryNode } from "@/features/catalog/schemas";
import { buildFooterColumns, buildSocialLinks, telHref } from "./footer-data";

const category = (n: number): CategoryNode => ({ id: n, name: `دسته ${n}`, slug: `c${n}`, icon: null, image: null, depth: 0, children: [] });
const brand = (n: number): BrandMini => ({ id: n, name: `برند ${n}`, slug: `b${n}`, icon: null });

describe("footer data", () => {
  it("links the first 8 categories and brands plus the all-categories page", () => {
    const columns = buildFooterColumns(Array.from({ length: 12 }, (_, i) => category(i + 1)), Array.from({ length: 12 }, (_, i) => brand(i + 1)));
    const categories = columns.find((c) => c.id === "categories");
    expect(categories?.links).toHaveLength(10);
    expect(categories?.links[0]).toEqual({ label: "همه محصولات", href: "/products" });
    expect(categories?.links[1]).toEqual({ label: "دسته 1", href: "/category/c1" });
    expect(categories?.links.at(-1)?.href).toBe("/categories");
    expect(columns.find((c) => c.id === "brands")?.links).toHaveLength(8);
    expect(columns.map((c) => c.id)).toEqual(["categories", "brands", "service", "account"]);
  });
  it("drops the brand column when there are no brands", () => {
    expect(buildFooterColumns([], []).map((c) => c.id)).not.toContain("brands");
  });
  it("shows only configured social networks", () => {
    const links = buildSocialLinks({ instagram: "https://instagram.com/x", telegram: undefined });
    expect(links.map((l) => l.id)).toEqual(["instagram"]);
    expect(buildSocialLinks({})).toEqual([]);
  });
  it("builds a clean tel: href", () => {
    expect(telHref("+98 21 1234-5678")).toBe("tel:+982112345678");
  });
});
