"use client";

import useEmblaCarousel from "embla-carousel-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { cn } from "@/lib/cn";
import { MediaImage } from "@/components/ui/media-image";
import type { HeroSlide } from "@/features/home/hero-slides";

const AUTOPLAY_MS = 5000;

/** Auto-playing hero banner carousel with dots. */
export function HeroSlider({ slides: heroSlides }: { slides: HeroSlide[] }) {
  const [viewportRef, embla] = useEmblaCarousel({ direction: "rtl", loop: true });
  const [selected, setSelected] = useState(0);

  const onSelect = useCallback(() => embla && setSelected(embla.selectedScrollSnap()), [embla]);

  useEffect(() => {
    if (!embla) return;
    embla.on("select", onSelect);
    const timer = setInterval(() => !document.hidden && embla.scrollNext(), AUTOPLAY_MS);
    return () => {
      clearInterval(timer);
      embla.off("select", onSelect);
    };
  }, [embla, onSelect]);

  return (
    <section aria-roledescription="carousel" className="relative">
      <div ref={viewportRef} className="overflow-hidden rounded-card">
        <div className="flex">
          {heroSlides.map((slide) => (
            <Link
              key={slide.href + slide.title}
              href={slide.href}
              className={cn(
                "relative flex aspect-[16/9] min-w-0 shrink-0 grow-0 basis-full flex-col justify-center gap-2 overflow-hidden p-6 sm:aspect-[3/1] sm:p-12",
                slide.tone === "primary" ? "bg-primary text-primary-fg" : "bg-accent text-accent-fg",
              )}
            >
              {slide.image && (
                <>
                  <MediaImage src={slide.image} alt={slide.title} sizes="(min-width: 1280px) 1100px, 100vw" priority />
                  <span className="absolute inset-0 bg-fg/45" aria-hidden />
                </>
              )}
              <h2 className="relative text-2xl font-black sm:text-4xl">{slide.title}</h2>
              {slide.subtitle && <p className="relative max-w-md text-sm opacity-90 sm:text-base">{slide.subtitle}</p>}
            </Link>
          ))}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
        {heroSlides.map((slide, index) => (
          <button
            key={slide.title}
            type="button"
            aria-label={slide.title}
            onClick={() => embla?.scrollTo(index)}
            className={cn("transition-smooth h-1.5 rounded-full bg-current opacity-40", selected === index ? "w-6 opacity-100" : "w-1.5")}
          />
        ))}
      </div>
    </section>
  );
}
