import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductDescription, toDescriptionHtml } from "@/features/catalog/components/product-description";

describe("toDescriptionHtml", () => {
  it("wraps legacy plain text into escaped paragraphs", () => {
    expect(toDescriptionHtml("اول\nدوم\n\nسوم & چهارم")).toBe("<p>اول<br>دوم</p><p>سوم &amp; چهارم</p>");
  });

  it("keeps stored markup untouched", () => {
    expect(toDescriptionHtml("<h2>عنوان</h2><p>متن</p>")).toBe("<h2>عنوان</h2><p>متن</p>");
  });
});

describe("ProductDescription", () => {
  it("renders headings inside the shared rich-content container", () => {
    const { container } = render(<ProductDescription html="<h2>معرفی</h2><p>متن</p>" />);
    expect(container.querySelector(".rich-content h2")?.textContent).toBe("معرفی");
  });
});
