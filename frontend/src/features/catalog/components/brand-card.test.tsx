import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { BrandMini } from "@/features/catalog/schemas";
import { BrandCard } from "./brand-card";

const brand: BrandMini = { id: 1, name: "بوش", slug: "bosch", icon: null };

describe("BrandCard", () => {
  it("links to the brand page and shows its name", () => {
    render(<BrandCard brand={brand} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/brand/bosch");
    expect(screen.getAllByText("بوش").length).toBeGreaterThan(0);
  });
  it("falls back to the brand initial when there is no logo", () => {
    const { container } = render(<BrandCard brand={brand} />);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getAllByText("ب")).toHaveLength(1);
  });
});
