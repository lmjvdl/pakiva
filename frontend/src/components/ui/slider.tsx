"use client";

import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import { useAutoplay } from "@/lib/hooks/use-autoplay";

interface SliderProps {
  children: ReactNode;
  slideClassName: string;
  className?: string;
  /** Auto-advance interval in ms (pauses on hover/touch/focus; off for reduced motion). */
  autoplayMs?: number;
}

/** RTL-aware free-scroll carousel with desktop arrows. */
export function Slider({ children, slideClassName, className, autoplayMs = 4500 }: SliderProps) {
  const [viewportRef, embla] = useEmblaCarousel({
    direction: "rtl",
    align: "start",
    dragFree: true,
    containScroll: "trimSnaps",
  });
  useAutoplay(embla, autoplayMs);
  return (
    <div className={cn("group/slider relative", className)}>
      <div ref={viewportRef} className="overflow-hidden">
        <div className="flex gap-3">
          {Children.map(children, (child) => (
            <div className={cn("min-w-0 shrink-0", slideClassName)}>{child}</div>
          ))}
        </div>
      </div>
      <SliderArrow side="start" label="قبلی" onClick={() => embla?.scrollPrev()} />
      <SliderArrow side="end" label="بعدی" onClick={() => embla?.scrollNext()} />
    </div>
  );
}

function SliderArrow({ side, label, onClick }: { side: "start" | "end"; label: string; onClick: () => void }) {
  const Icon = side === "start" ? ChevronRight : ChevronLeft;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "transition-smooth absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full",
        "border border-border bg-glass opacity-0 shadow-card backdrop-blur-md hover:scale-105 md:flex",
        "group-hover/slider:opacity-100",
        side === "start" ? "-start-3" : "-end-3",
      )}
    >
      <Icon className="size-5" />
    </button>
  );
}
