import type { BuyerPhoto } from "@/features/buyer-photos/schemas";
import type { ProductDetail } from "@/features/catalog/schemas";

export type GalleryGroup = "journal" | "store" | "buyer";

/** Display order of the groups: swiping runs journal -> store -> buyers. */
export const GALLERY_GROUPS: readonly GalleryGroup[] = ["journal", "store", "buyer"];

export interface GallerySlide {
  key: string;
  group: GalleryGroup;
  src: string;
  alt: string;
  /** Buyer photos only. */
  caption?: string;
  author?: string;
}

/** Flatten the three photo sources into one ordered slide list. */
export function buildSlides(images: ProductDetail["images"], buyerPhotos: readonly BuyerPhoto[], title: string): GallerySlide[] {
  const staff = (group: "journal" | "store") =>
    images
      .filter((image) => image.kind === group)
      .map((image): GallerySlide => ({ key: `${group}-${image.id}`, group, src: image.image, alt: image.alt || title }));
  const buyers = buyerPhotos.map(
    (photo): GallerySlide => ({ key: `buyer-${photo.id}`, group: "buyer", src: photo.image, alt: photo.caption || title, caption: photo.caption, author: photo.author_name }),
  );
  return [...staff("journal"), ...staff("store"), ...buyers];
}

export interface GalleryTab {
  group: GalleryGroup;
  count: number;
  /** Index of the group's first slide. */
  start: number;
}

/**
 * Tabs for the groups that actually have photos. Returns nothing unless some group beyond the first exists,
 * so a product with only journal photos shows no tab bar at all.
 */
export function buildTabs(slides: readonly GallerySlide[]): GalleryTab[] {
  const tabs = GALLERY_GROUPS.flatMap((group): GalleryTab[] => {
    const start = slides.findIndex((slide) => slide.group === group);
    return start < 0 ? [] : [{ group, start, count: slides.filter((slide) => slide.group === group).length }];
  });
  return tabs.length > 1 ? tabs : [];
}
