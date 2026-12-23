import { describe, expect, it } from "vitest";

import type { CategoryNode, ProductListItem } from "@/features/catalog/schemas";
import { buildFooterColumns, buildSocialLinks, legalLinks, parseEnamadUrl, telHref } from "./footer-data";

const category = (n: number): CategoryNode => ({ id: n, name: `دسته ${n}`, slug: `c${n}`, icon: null, image: null, depth: 0, children: [] });
const product = (n: number): ProductListItem => ({
  id: n, title: `کالا ${n}`, slug: `p${n}`, brand: { id: 1, name: "برند", slug: "b", icon: null }, category: { id: 1, name: "دسته", slug: "c" },
  cover: `/media/p${n}.webp`, price: 2000, final_price: 1500, discount_percent: 25, has_discount: true, discount_ends_at: null, in_stock: true, sold_count: n, options: [], option_title: "", has_variants: false, colors: [], min_price: 2000, min_final_price: 1500, price_varies: false, installments: [],
});

describe("footer data", () => {
  it("links the first 8 categories and 4 best sellers plus the all-categories page", () => {
    const columns = buildFooterColumns(Array.from({ length: 12 }, (_, i) => category(i + 1)), Array.from({ length: 12 }, (_, i) => product(i + 1)));
    const categories = columns.find((c) => c.id === "categories");
    expect(categories?.links).toHaveLength(10);
    expect(categories?.links[0]).toEqual({ label: "همه محصولات", href: "/products" });
    expect(categories?.links[1]).toEqual({ label: "دسته 1", href: "/category/c1" });
    expect(categories?.links.at(-1)?.href).toBe("/categories");
    expect(columns.find((c) => c.id === "best-sellers")?.links).toHaveLength(4);
    expect(columns.map((c) => c.id)).toEqual(["categories", "best-sellers", "service", "account"]);
  });
  it("describes best sellers with link, thumbnail and final price", () => {
    const [first] = buildFooterColumns([], [product(1)]).find((c) => c.id === "best-sellers")?.links ?? [];
    expect(first).toEqual({ label: "کالا 1", href: "/product/p1", image: "/media/p1.webp", caption: "۱٬۵۰۰ تومان" });
  });
  it("drops the best-sellers column when there are none", () => {
    expect(buildFooterColumns([], []).map((c) => c.id)).not.toContain("best-sellers");
  });
  it("shows only configured social networks", () => {
    const links = buildSocialLinks({ instagram: "https://instagram.com/x", telegram: undefined });
    expect(links.map((l) => l.id)).toEqual(["instagram"]);
    expect(buildSocialLinks({})).toEqual([]);
  });
  it("builds a clean tel: href", () => {
    expect(telHref("+98 21 1234-5678")).toBe("tel:+982112345678");
  });

  it("links every policy page a trust-seal review requires", () => {
    expect(legalLinks.map((link) => link.href)).toEqual(["/terms", "/privacy", "/shipping", "/payment-methods", "/return-policy"]);
  });
  it("builds the official e-Namad badge only from a valid trust-seal URL", () => {
    expect(parseEnamadUrl("https://trustseal.enamad.ir/?id=123456&Code=AbC123")).toEqual({
      href: "https://trustseal.enamad.ir/?id=123456&Code=AbC123",
      image: "https://trustseal.enamad.ir/logo.aspx?id=123456&Code=AbC123",
    });
    expect(parseEnamadUrl("https://evil.example/?id=1&Code=2")).toBeNull();
    expect(parseEnamadUrl("https://trustseal.enamad.ir/")).toBeNull();
    expect(parseEnamadUrl(undefined)).toBeNull();
  });
});
