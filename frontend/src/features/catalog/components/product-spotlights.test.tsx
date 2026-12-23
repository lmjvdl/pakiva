import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ProductListItem } from "@/features/catalog/schemas";

import { ProductSpotlights, isShortRow } from "./product-spotlights";

const product = (id: number, in_stock = true): ProductListItem => ({
  id, title: `کالا ${id}`, slug: `p-${id}`, brand: { id: 1, name: "برند", slug: "b", icon: null }, price: 1000, final_price: 1000, min_price: 1000, min_final_price: 1000, price_varies: false,
  discount_percent: 0, discount_ends_at: null, in_stock, cover: null, colors: [], options: [], option_title: "", has_variants: false,
} as unknown as ProductListItem);

describe("ProductSpotlights", () => {
  it("is used only for rows that would leave the screen half empty", () => {
    expect(isShortRow([1, 2, 3].map((id) => product(id)))).toBe(true);
    expect(isShortRow([1, 2, 3, 4].map((id) => product(id)))).toBe(false);
  });

  it("links every product and replaces the price of sold-out ones", () => {
    render(<ProductSpotlights products={[product(1), product(2, false)]} />);
    expect(screen.getByRole("link", { name: "کالا 1" })).toHaveAttribute("href", "/product/p-1");
    expect(screen.getAllByText("تومان")).toHaveLength(1);
    expect(screen.getByText("ناموجود")).toBeInTheDocument();
  });
});
