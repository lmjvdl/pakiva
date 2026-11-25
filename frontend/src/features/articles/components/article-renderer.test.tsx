import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { articleNodeSchema, type ArticleNode } from "@/features/articles/schemas";
import { ArticleRenderer } from "./article-renderer";

const el = (tag: string, children: ArticleNode[] = [], props: Record<string, string | number> = {}): ArticleNode => ({ type: "element", tag, props, children });
const text = (value: string): ArticleNode => ({ type: "text", value });

describe("ArticleRenderer", () => {
  it("renders whitelisted structure with heading anchors, safe links and FAQ", () => {
    const { container } = render(
      <ArticleRenderer
        products={[]}
        content={[
          el("h2", [text("سرفصل")]),
          el("p", [text("متن "), el("a", [text("لینک بیرونی")], { href: "https://example.com" })]),
          el("FaqItem", [el("p", [text("پاسخ")])], { question: "سؤال؟" }),
        ]}
      />,
    );
    expect(container.querySelector("h2")?.id).toBe("سرفصل");
    const link = screen.getByText("لینک بیرونی");
    expect(link).toHaveAttribute("rel", "noopener noreferrer nofollow");
    expect(link).toHaveAttribute("target", "_blank");
    expect(container.querySelector("details summary")?.textContent).toBe("سؤال؟");
  });

  it("drops unknown tags (keeps their text) and never emits script elements", () => {
    const { container } = render(
      <ArticleRenderer products={[]} content={[el("script", [text("alert(1)")]), el("marquee", [text("بی‌خطر")])]} />,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("marquee")).toBeNull();
    expect(container.textContent).toContain("بی‌خطر");
  });

  it("validates tree payloads", () => {
    expect(articleNodeSchema.safeParse({ type: "element", tag: "p", props: { a: 1 }, children: [{ type: "text", value: "x" }] }).success).toBe(true);
    expect(articleNodeSchema.safeParse({ type: "element", tag: "p", props: { a: {} }, children: [] }).success).toBe(false);
  });
});
