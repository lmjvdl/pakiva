"use client";

import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import type { ProductDetail } from "@/features/catalog/schemas";

interface ProductLightboxProps {
  images: ProductDetail["images"];
  title: string;
  startIndex: number;
  onClose: () => void;
}

const controlClass =
  "transition-smooth flex size-11 items-center justify-center rounded-full bg-scrim text-on-scrim hover:opacity-80 focus-visible:outline-2 focus-visible:outline-primary";

/** Full-screen swipeable gallery with thumbnails and keyboard support. */
export function ProductLightbox({ images, title, startIndex, onClose }: ProductLightboxProps) {
  const [emblaRef, embla] = useEmblaCarousel({ direction: "rtl", startIndex, loop: images.length > 1 });
  const [selected, setSelected] = useState(startIndex);
  const [thumbsRef, thumbs] = useEmblaCarousel({ direction: "rtl", containScroll: "keepSnaps", dragFree: true });

  const prev = useCallback(() => embla?.scrollPrev(), [embla]);
  const next = useCallback(() => embla?.scrollNext(), [embla]);

  useEffect(() => {
    if (!embla) return;
    const sync = () => {
      const index = embla.selectedScrollSnap();
      setSelected(index);
      thumbs?.scrollTo(index);
    };
    embla.on("select", sync);
    return () => {
      embla.off("select", sync);
    };
  }, [embla, thumbs]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") next();
      if (event.key === "ArrowRight") prev();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, next, prev]);

  const many = images.length > 1;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} dir="rtl" className="fixed inset-0 z-[100] flex flex-col bg-scrim backdrop-blur-sm">
      <div className="flex items-center justify-between p-3">
        <button type="button" onClick={onClose} aria-label="بستن" className={controlClass}>
          <X className="size-5" />
        </button>
        {many && (
          <span className="rounded-full bg-scrim px-3 py-1 text-sm text-on-scrim">
            {formatNumber(selected + 1)} / {formatNumber(images.length)}
          </span>
        )}
      </div>

      <div className="relative min-h-0 flex-1" onClick={(event) => event.target === event.currentTarget && onClose()}>
        <div ref={emblaRef} className="absolute inset-0 overflow-hidden" onClick={(event) => event.target === event.currentTarget && onClose()}>
          <div className="flex h-full">
            {images.map((image, index) => (
              <div key={image.id} className="relative h-full min-w-0 shrink-0 grow-0 basis-full p-2 sm:p-6">
                <div className="relative size-full">
                <MediaImage src={image.image} alt={image.alt || `${title} ${index + 1}`} sizes="100vw" fit="contain" priority={index === startIndex} />
                </div>
              </div>
            ))}
          </div>
        </div>
        {many && (
          <>
            <button type="button" onClick={next} aria-label="تصویر بعدی" className={cn(controlClass, "absolute start-3 top-1/2 hidden -translate-y-1/2 sm:flex")}>
              <ChevronLeft className="size-6" />
            </button>
            <button type="button" onClick={prev} aria-label="تصویر قبلی" className={cn(controlClass, "absolute end-3 top-1/2 hidden -translate-y-1/2 sm:flex")}>
              <ChevronRight className="size-6" />
            </button>
          </>
        )}
      </div>

      {many && (
        <div ref={thumbsRef} className="overflow-hidden p-3">
          <div className="flex justify-center gap-2">
            {images.map((image, index) => (
              <button
                key={image.id}
                type="button"
                onClick={() => embla?.scrollTo(index)}
                aria-label={`${title} ${index + 1}`}
                aria-current={index === selected}
                className={cn(
                  "transition-smooth relative size-16 shrink-0 overflow-hidden rounded-xl border-2",
                  index === selected ? "border-primary" : "border-transparent opacity-60 hover:opacity-100",
                )}
              >
                <MediaImage src={image.image} alt="" sizes="64px" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
