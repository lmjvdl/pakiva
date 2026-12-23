import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ProductListItem } from "@/features/catalog/schemas";
import { ProductCard } from "./product-card";

const product: ProductListItem = {
  id: 1, title: "یخچال ساید", slug: "glass", brand: { id: 1, name: "آریا", slug: "arya", icon: null },
  category: { id: 1, name: "یخچال", slug: "cups" }, cover: null, price: 100000, final_price: 90000,
  discount_percent: 10, has_discount: true, discount_ends_at: null, in_stock: false, sold_count: 3,
  options: [], option_title: "", has_variants: false, colors: [{ name: "سفید", hex_code: "#FFFFFF" }, { name: "مشکی", hex_code: "#000000" }],
  min_price: 100000, min_final_price: 90000, price_varies: false, installments: [],
};

describe("ProductCard", () => {
  it("links to the product and shows brand, discount and stock state", () => {
    render(<ProductCard product={product} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/product/glass");
    expect(screen.getByText("آریا")).toBeInTheDocument();
    expect(screen.getByText("۱۰٪")).toBeInTheDocument();
    expect(screen.getByText("ناموجود")).toBeInTheDocument();
  });
  it("shows a swatch per available color", () => {
    render(<ProductCard product={product} />);
    expect(screen.getByRole("list", { name: "رنگ" }).querySelectorAll("li")).toHaveLength(2);
  });
  it("shows the lowest color price with «از» when colors are priced differently", () => {
    render(<ProductCard product={{ ...product, min_final_price: 80000, price_varies: true }} />);
    expect(screen.getByText("از")).toBeInTheDocument();
    expect(screen.getByText("۸۰٬۰۰۰")).toBeInTheDocument();
  });
  it("hides the swatch row for products without colors", () => {
    render(<ProductCard product={{ ...product, options: [], option_title: "", has_variants: false, colors: [] }} />);
    expect(screen.queryByRole("list", { name: "رنگ" })).toBeNull();
  });
  it("shows a countdown only for discounts that have an end date", () => {
    const { rerender } = render(<ProductCard product={product} />);
    expect(screen.queryByRole("timer")).toBeNull();
    rerender(<ProductCard product={{ ...product, discount_ends_at: new Date(Date.now() + 3 * 3600_000).toISOString() }} />);
    expect(screen.getByRole("timer")).toBeInTheDocument();
  });
});
