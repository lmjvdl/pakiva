import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HeroProductsCta } from "@/features/home/components/hero-products-cta";
import { strings } from "@/lib/strings";

describe("HeroProductsCta", () => {
  it("links to the full product listing", () => {
    render(<HeroProductsCta />);
    const link = screen.getByRole("link", { name: new RegExp(strings.shopAllProducts) });
    expect(link.getAttribute("href")).toBe("/products");
  });
});
