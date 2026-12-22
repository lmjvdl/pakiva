import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ProductGallery } from "@/features/catalog/components/product-gallery";

const embla = vi.hoisted(() => vi.fn<(options: { loop?: boolean }) => unknown[]>(() => [() => undefined, undefined]));
vi.mock("embla-carousel-react", () => ({ default: embla }));
vi.mock("next/navigation", () => ({ usePathname: () => "/product/kettle" }));
vi.mock("@/features/buyer-photos/components/buyer-photo-upload", () => ({ BuyerPhotoUpload: () => null }));

const images = [
  { id: 1, image: "/media/a.webp", kind: "journal" as const, alt: "", sort_order: 0 },
  { id: 2, image: "/media/b.webp", kind: "journal" as const, alt: "", sort_order: 0 },
];
const storeImage = { id: 3, image: "/media/s.webp", kind: "store" as const, alt: "", sort_order: 0 };
const buyerPhoto = { id: 7, image: "/media/b7.webp", caption: "نمای جلو", author_name: "سارا م.", created_at: "2026-01-01T00:00:00Z" };

const openLightbox = () => fireEvent.click(screen.getByLabelText(/Kettle$/, { selector: "button.cursor-zoom-in" }));

describe("ProductGallery", () => {
  it("opens the lightbox on click and closes it with Escape", () => {
    render(<ProductGallery slug="kettle" images={images} buyerPhotos={[]} title="Kettle" />);
    expect(screen.queryByRole("dialog")).toBeNull();
    openLightbox();
    expect(screen.getByRole("dialog")).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows no group tabs when the product only has journal photos", () => {
    render(<ProductGallery slug="kettle" images={images} buyerPhotos={[]} title="Kettle" />);
    openLightbox();
    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("shows only the tabs of groups that have photos", () => {
    render(<ProductGallery slug="kettle" images={images} buyerPhotos={[buyerPhoto]} title="Kettle" />);
    openLightbox();
    const tabs = screen.getAllByRole("tab").map((tab) => tab.textContent);
    expect(tabs).toHaveLength(2);
    expect(tabs[0]).toContain("ژورنالی");
    expect(tabs[1]).toContain("خریداران");
  });

  it("shows all three tabs and the buyer's caption when every group has photos", () => {
    render(<ProductGallery slug="kettle" images={[...images, storeImage]} buyerPhotos={[buyerPhoto]} title="Kettle" />);
    openLightbox();
    expect(screen.getAllByRole("tab")).toHaveLength(3);
  });

  it("shows the whole photo inside a square frame", () => {
    render(<ProductGallery slug="kettle" images={images} buyerPhotos={[]} title="Kettle" />);
    const frame = screen.getByLabelText(/Kettle$/, { selector: "button.cursor-zoom-in" });
    expect(frame).toHaveClass("aspect-square");
    expect(frame.querySelector("img")).toHaveClass("object-contain");
  });

  it("stops at the first and last photo instead of looping", () => {
    render(<ProductGallery slug="kettle" images={images} buyerPhotos={[]} title="Kettle" />);
    openLightbox();
    expect(embla.mock.calls.some(([options]) => options.loop)).toBe(false);
    expect(screen.getByLabelText("تصویر قبلی")).toBeDisabled();
    expect(screen.getByLabelText("تصویر بعدی")).toBeEnabled();
  });
});
