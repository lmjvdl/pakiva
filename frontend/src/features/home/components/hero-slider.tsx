"use client";

import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState } from "react";

import { useAutoplay } from "@/lib/hooks/use-autoplay";
import { HeroControls } from "@/features/home/components/hero-controls";
import { HeroSlideCard } from "@/features/home/components/hero-slide-card";
import type { HeroSlide } from "@/features/home/hero-slides";

const AUTOPLAY_MS = 5000;

/** Auto-playing hero banner carousel with arrows and pagination. */
export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [viewportRef, embla] = useEmblaCarousel({ direction: "rtl", loop: true });
  const [selected, setSelected] = useState(0);

  const onSelect = useCallback(() => embla && setSelected(embla.selectedScrollSnap()), [embla]);

  useEffect(() => {
    if (!embla) return;
    embla.on("select", onSelect);
    return () => {
      embla.off("select", onSelect);
    };
  }, [embla, onSelect]);
  useAutoplay(embla, AUTOPLAY_MS);

  return (
    <section aria-roledescription="carousel" className="relative min-w-0">
      <div ref={viewportRef} className="overflow-hidden rounded-card shadow-card">
        <div className="flex">
          {slides.map((slide, index) => (
            <HeroSlideCard key={slide.href + slide.title} slide={slide} priority={index === 0} />
          ))}
        </div>
      </div>
      <HeroControls
        labels={slides.map((slide) => slide.title)}
        selected={selected}
        onSelect={(index) => embla?.scrollTo(index)}
        onPrev={() => embla?.scrollPrev()}
        onNext={() => embla?.scrollNext()}
      />
    </section>
  );
}
