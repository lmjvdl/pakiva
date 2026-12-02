"use client";

import { useState } from "react";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import { ProductLightbox } from "@/features/catalog/components/product-lightbox";
import type { ProductDetail } from "@/features/catalog/schemas";

/** Main image with thumbnail switcher; clicking the image opens a full-screen gallery. */
export function ProductGallery({ images, title }: { images: ProductDetail["images"]; title: string }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const current = images[active];
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => current && setOpen(true)}
        aria-label={`مشاهده‌ی تصویر ${title}`}
        className="relative aspect-square cursor-zoom-in overflow-hidden rounded-card border border-border bg-surface-raised"
      >
        <MediaImage src={current?.image} alt={current?.alt || title} sizes="(min-width: 1024px) 480px, 100vw" priority />
      </button>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`${title} ${index + 1}`}
              className={cn(
                "transition-smooth relative size-16 shrink-0 overflow-hidden rounded-xl border-2",
                index === active ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <MediaImage src={image.image} alt="" sizes="64px" />
            </button>
          ))}
        </div>
      )}
      {open && <ProductLightbox images={images} title={title} startIndex={active} onClose={() => setOpen(false)} />}
    </div>
  );
}
