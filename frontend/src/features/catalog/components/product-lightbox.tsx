"use client";

import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { buildTabs, type GalleryGroup, type GallerySlide } from "@/features/catalog/lib/gallery";
import { strings } from "@/lib/strings";

const GROUP_LABELS: Record<GalleryGroup, string> = { journal: strings.galleryJournal, store: strings.galleryStore, buyer: strings.galleryBuyers };

interface ProductLightboxProps {
  slides: readonly GallerySlide[];
  title: string;
  startIndex: number;
  onClose: () => void;
}

const controlClass =
  "transition-smooth flex size-11 items-center justify-center rounded-full bg-scrim text-on-scrim hover:opacity-80 focus-visible:outline-2 focus-visible:outline-primary";

/** Full-screen swipeable gallery that stops at the first and last photo, with thumbnails and keyboard support. */
export function ProductLightbox({ slides, title, startIndex, onClose }: ProductLightboxProps) {
  const [emblaRef, embla] = useEmblaCarousel({ direction: "rtl", startIndex });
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

  const many = slides.length > 1;
  const tabs = buildTabs(slides);
  const activeGroup = slides[selected]?.group;
  const caption = slides[selected]?.caption;
  const author = slides[selected]?.author;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} dir="rtl" className="fixed inset-0 z-[100] flex flex-col bg-scrim backdrop-blur-sm">
      <div className="flex items-center justify-between p-3">
        <button type="button" onClick={onClose} aria-label="بستن" className={controlClass}>
          <X className="size-5" />
        </button>
        {tabs.length > 0 && (
          <div role="tablist" aria-label={strings.galleryTabs} className="flex min-w-0 gap-1 overflow-x-auto rounded-full bg-scrim p-1">
            {tabs.map((tab) => (
              <button
                key={tab.group}
                type="button"
                role="tab"
                aria-selected={tab.group === activeGroup}
                onClick={() => embla?.scrollTo(tab.start)}
                className={cn(
                  "transition-smooth min-h-9 shrink-0 rounded-full px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary",
                  tab.group === activeGroup ? "bg-primary text-primary-fg" : "text-on-scrim hover:opacity-80",
                )}
              >
                {GROUP_LABELS[tab.group]} ({formatNumber(tab.count)})
              </button>
            ))}
          </div>
        )}
        {many && (
          <span className="rounded-full bg-scrim px-3 py-1 text-sm text-on-scrim">
            {formatNumber(selected + 1)} / {formatNumber(slides.length)}
          </span>
        )}
      </div>

      <div className="relative min-h-0 flex-1" onClick={(event) => event.target === event.currentTarget && onClose()}>
        <div ref={emblaRef} className="absolute inset-0 overflow-hidden" onClick={(event) => event.target === event.currentTarget && onClose()}>
          <div className="flex h-full">
            {slides.map((slide, index) => (
              <div key={slide.key} className="relative h-full min-w-0 shrink-0 grow-0 basis-full p-2 sm:p-6">
                <div className="relative size-full">
                  <MediaImage src={slide.src} alt={slide.alt || `${title} ${index + 1}`} sizes="100vw" fit="contain" priority={index === startIndex} />
                </div>
              </div>
            ))}
          </div>
        </div>
        {many && (
          <>
            <button type="button" onClick={next} disabled={selected === slides.length - 1} aria-label="تصویر بعدی" className={cn(controlClass, "end-3 absolute top-1/2 hidden -translate-y-1/2 disabled:pointer-events-none disabled:opacity-30 sm:flex")}>
              <ChevronLeft className="size-6" />
            </button>
            <button type="button" onClick={prev} disabled={selected === 0} aria-label="تصویر قبلی" className={cn(controlClass, "start-3 absolute top-1/2 hidden -translate-y-1/2 disabled:pointer-events-none disabled:opacity-30 sm:flex")}>
              <ChevronRight className="size-6" />
            </button>
          </>
        )}
      </div>

      {(caption || author) && (
        <div className="px-4 pb-2 text-center text-sm text-on-scrim">
          {caption && <p className="leading-7">{caption}</p>}
          {author && <p className="text-xs opacity-70">{strings.buyerPhotoBy} {author}</p>}
        </div>
      )}

      {many && (
        <div ref={thumbsRef} className="overflow-hidden p-3">
          <div className="flex justify-center gap-2">
            {slides.map((slide, index) => (
              <button
                key={slide.key}
                type="button"
                onClick={() => embla?.scrollTo(index)}
                aria-label={`${title} ${index + 1}`}
                aria-current={index === selected}
                className={cn(
                  "transition-smooth relative size-16 shrink-0 overflow-hidden rounded-xl border-2",
                  index === selected ? "border-primary" : "border-transparent opacity-60 hover:opacity-100",
                )}
              >
                <MediaImage src={slide.src} alt="" sizes="64px" fit="contain" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
