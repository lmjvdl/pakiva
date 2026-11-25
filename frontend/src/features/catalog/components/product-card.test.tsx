import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ProductListItem } from "@/features/catalog/schemas";
import { ProductCard } from "./product-card";

const product: ProductListItem = {
  id: 1, title: "لیوان کاغذی", slug: "glass", brand: { id: 1, name: "آریا", slug: "arya", icon: null },
  category: { id: 1, name: "لیوان", slug: "cups" }, cover: null, price: 100000, final_price: 90000,
  discount_percent: 10, has_discount: true, in_stock: false, sold_count: 3,
};

describe("ProductCard", () => {
  it("links to the product and shows brand, discount and stock state", () => {
    render(<ProductCard product={product} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/product/glass");
    expect(screen.getByText("آریا")).toBeInTheDocument();
    expect(screen.getByText("۱۰٪")).toBeInTheDocument();
    expect(screen.getByText("ناموجود")).toBeInTheDocument();
  });
});
