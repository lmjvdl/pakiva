import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Footer } from "./footer";

const categories = [{ id: 1, name: "یخچال", slug: "cups", icon: null, image: null, depth: 0, children: [] }];
const bestSellers = [{
  id: 1, title: "یخچال آریا", slug: "arya-fridge", brand: { id: 1, name: "آریا", slug: "arya", icon: null }, category: { id: 1, name: "یخچال", slug: "cups" },
  cover: null, price: 100000, final_price: 90000, discount_percent: 10, has_discount: true, discount_ends_at: null, in_stock: true, sold_count: 9, options: [], option_title: "", has_variants: false, colors: [], min_price: 100000, min_final_price: 90000, price_varies: false, installments: [],
}];

describe("Footer", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  });

  it("renders crawlable internal links and no contact block without configuration", () => {
    const { container } = render(<Footer categories={categories} bestSellers={bestSellers} />);
    expect(container.querySelector("footer")).not.toBeNull();
    expect(screen.getByRole("link", { name: "یخچال" })).toHaveAttribute("href", "/category/cups");
    expect(screen.getByRole("link", { name: /یخچال آریا/ })).toHaveAttribute("href", "/product/arya-fridge");
    expect(screen.getByRole("link", { name: "همه محصولات" })).toHaveAttribute("href", "/products");
    expect(screen.getByRole("link", { name: "پیگیری سفارش" })).toHaveAttribute("href", "/orders");
    expect(container.querySelector('a[href^="tel:"]')).toBeNull();
    expect(container.querySelector('a[href^="mailto:"]')).toBeNull();
    expect(screen.getByText(/تمامی حقوق محفوظ است/)).toBeInTheDocument();
  });
  it("keeps every link group visible under its own heading, with the installment gateways beside them", () => {
    render(<Footer categories={categories} bestSellers={bestSellers} />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual(["دسته‌بندی‌ها", "پرفروش‌ها", "خدمات", "حساب من"]);
    expect(screen.getByRole("img", { name: "دیجی‌پی" }).closest("a")).toHaveAttribute("href", "/payment-methods");
  });
});
