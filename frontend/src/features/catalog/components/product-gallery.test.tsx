import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ProductGallery } from "@/features/catalog/components/product-gallery";

vi.mock("embla-carousel-react", () => ({
  default: () => [() => undefined, undefined],
}));

const images = [
  { id: 1, image: "/media/a.webp", alt: "", sort_order: 0 },
  { id: 2, image: "/media/b.webp", alt: "", sort_order: 0 },
];

describe("ProductGallery", () => {
  it("opens the lightbox on click and closes it with Escape", () => {
    render(<ProductGallery images={images} title="Kettle" />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByLabelText(/Kettle$/, { selector: "button.cursor-zoom-in" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
