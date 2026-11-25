import { describe, expect, it } from "vitest";

import type { ArticleNode } from "@/features/articles/schemas";
import { collectFaqs, collectHeadings, collectProductSlugs, slugifyHeading } from "./tree";

const el = (tag: string, children: ArticleNode[] = [], props: Record<string, string> = {}): ArticleNode => ({ type: "element", tag, props, children });
const text = (value: string): ArticleNode => ({ type: "text", value });

const tree: ArticleNode[] = [
  el("h2", [text("معرفی لیوان")]),
  el("h2", [text("معرفی لیوان")]),
  el("h3", [text("جنس")], { id: "material" }),
  el("ProductCard", [], { slug: "demo-1" }),
  el("ProductCard", [], { slug: "demo-1" }),
  el("FaqItem", [el("p", [text("سه روز کاری")])], { question: "ارسال چند روزه است؟" }),
];

describe("article tree helpers", () => {
  it("slugifies Persian headings", () => {
    expect(slugifyHeading("معرفی  لیوان؟!")).toBe("معرفی-لیوان");
  });
  it("collects headings with unique ids and honours explicit ids", () => {
    expect(collectHeadings(tree).map((h) => h.id)).toEqual(["معرفی-لیوان", "معرفی-لیوان-2", "material"]);
  });
  it("collects unique product slugs and faqs", () => {
    expect(collectProductSlugs(tree)).toEqual(["demo-1"]);
    expect(collectFaqs(tree)).toEqual([{ question: "ارسال چند روزه است؟", answer: "سه روز کاری" }]);
  });
});
