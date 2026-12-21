import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { CategoryNode } from "@/features/catalog/schemas";
import { CategoriesSection } from "@/features/home/components/categories-section";

function node(id: number, name: string): CategoryNode {
  return { id, name, slug: `cat-${id}`, icon: null, image: null, depth: 0, children: [] };
}

describe("CategoriesSection", () => {
  it("lays tiles out in a flex strip so adjacent tiles never overlap", () => {
    render(<CategoriesSection categories={[node(1, "اول"), node(2, "دوم")]} />);
    const strip = screen.getByRole("link", { name: /اول/ }).parentElement;
    expect(strip?.className).toContain("flex");
    expect(strip?.className).not.toContain("grid");
  });
});
