import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Footer } from "./footer";

const categories = [{ id: 1, name: "یخچال", slug: "cups", icon: null, image: null, depth: 0, children: [] }];
const brands = [{ id: 1, name: "آریا", slug: "arya", icon: null }];

describe("Footer", () => {
  it("renders crawlable internal links and no contact block without configuration", () => {
    const { container } = render(<Footer categories={categories} brands={brands} />);
    expect(container.querySelector("footer")).not.toBeNull();
    expect(screen.getByRole("link", { name: "یخچال" })).toHaveAttribute("href", "/category/cups");
    expect(screen.getByRole("link", { name: "آریا" })).toHaveAttribute("href", "/brand/arya");
    expect(screen.getByRole("link", { name: "همه محصولات" })).toHaveAttribute("href", "/products");
    expect(screen.getByRole("link", { name: "پیگیری سفارش" })).toHaveAttribute("href", "/orders");
    expect(container.querySelector('a[href^="tel:"]')).toBeNull();
    expect(container.querySelector('a[href^="mailto:"]')).toBeNull();
    expect(screen.getByText(/تمامی حقوق محفوظ است/)).toBeInTheDocument();
  });
  it("groups navigation links under accessible accordion headings", () => {
    render(<Footer categories={categories} brands={brands} />);
    const toggle = screen.getByRole("button", { name: "دسته‌بندی‌ها" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAttribute("aria-controls");
  });
});
