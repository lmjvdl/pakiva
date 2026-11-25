"use client";

import { useState } from "react";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import type { ProductDetail } from "@/features/catalog/schemas";

/** Main image with thumbnail switcher. */
export function ProductGallery({ images, title }: { images: ProductDetail["images"]; title: string }) {
  const [active, setActive] = useState(0);
  const current = images[active];
  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-square overflow-hidden rounded-card border border-border bg-surface-raised">
        <MediaImage src={current?.image} alt={current?.alt || title} sizes="(min-width: 1024px) 480px, 100vw" priority />
      </div>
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
    </div>
  );
}
