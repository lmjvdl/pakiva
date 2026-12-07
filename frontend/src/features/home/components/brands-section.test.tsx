import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { BrandMini } from "@/features/catalog/schemas";
import { BrandsSection } from "./brands-section";

vi.mock("@/components/ui/slider", () => ({ Slider: ({ children }: { children: ReactNode }) => <div>{children}</div> }));

const withLogo: BrandMini = { id: 1, name: "بوش", slug: "bosch", icon: "/media/brands/bosch.webp" };
const withoutLogo: BrandMini = { id: 2, name: "پلار", slug: "polar", icon: null };
const emptyLogo: BrandMini = { id: 3, name: "امید", slug: "omid", icon: "" };

describe("BrandsSection", () => {
  it("shows only brands that have a logo", () => {
    render(<BrandsSection brands={[withLogo, withoutLogo, emptyLogo]} />);
    expect(screen.getAllByRole("link").map((l) => l.getAttribute("href"))).toEqual(["/brand/bosch"]);
  });
  it("renders nothing when no brand has a logo", () => {
    const { container } = render(<BrandsSection brands={[withoutLogo, emptyLogo]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
