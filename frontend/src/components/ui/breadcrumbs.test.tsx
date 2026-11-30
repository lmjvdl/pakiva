import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Breadcrumbs } from "./breadcrumbs";

describe("Breadcrumbs", () => {
  it("starts at Home, links ancestors and marks the current page", () => {
    render(<Breadcrumbs items={[{ name: "دسته‌بندی‌ها", href: "/categories" }, { name: "یخچال", href: "/category/cups" }]} />);
    expect(screen.getByRole("link", { name: "خانه" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "دسته‌بندی‌ها" })).toHaveAttribute("href", "/categories");
    expect(screen.queryByRole("link", { name: "یخچال" })).toBeNull();
    expect(screen.getByText("یخچال")).toHaveAttribute("aria-current", "page");
  });
  it("emits BreadcrumbList JSON-LD with absolute URLs when asked", () => {
    const { container } = render(<Breadcrumbs structuredData items={[{ name: "محصولات", href: "/products" }]} />);
    const data = JSON.parse(container.querySelector('script[type="application/ld+json"]')?.textContent ?? "{}");
    expect(data["@type"]).toBe("BreadcrumbList");
    expect(data.itemListElement.map((i: { position: number; name: string }) => [i.position, i.name])).toEqual([[1, "خانه"], [2, "محصولات"]]);
    expect(data.itemListElement[1].item).toMatch(/^https?:\/\/.+\/products$/);
  });
  it("omits JSON-LD by default (private pages)", () => {
    const { container } = render(<Breadcrumbs items={[{ name: "سبد خرید", href: "/cart" }]} />);
    expect(container.querySelector('script[type="application/ld+json"]')).toBeNull();
  });
});
