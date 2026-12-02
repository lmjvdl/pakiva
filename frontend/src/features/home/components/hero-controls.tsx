import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/cn";

interface HeroControlsProps {
  labels: string[];
  selected: number;
  onSelect: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
}

const arrow =
  "transition-smooth hidden size-11 items-center justify-center rounded-full bg-glass text-fg shadow-card backdrop-blur-md hover:scale-105 sm:flex";

/** Pagination pills and previous/next arrows for the hero slider. */
export function HeroControls({ labels, selected, onSelect, onPrev, onNext }: HeroControlsProps) {
  return (
    <>
      <button type="button" aria-label="اسلاید قبلی" onClick={onPrev} className={cn(arrow, "absolute start-4 top-1/2 -translate-y-1/2")}>
        <ChevronRight className="size-5" />
      </button>
      <button type="button" aria-label="اسلاید بعدی" onClick={onNext} className={cn(arrow, "absolute end-4 top-1/2 -translate-y-1/2")}>
        <ChevronLeft className="size-5" />
      </button>
      <div className="absolute bottom-4 start-6 sm:start-12">
        <div className="flex items-center gap-1.5 rounded-full bg-glass px-3 py-2 shadow-card backdrop-blur-md">
          {labels.map((label, index) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              aria-current={selected === index}
              onClick={() => onSelect(index)}
              className={cn(
                "transition-smooth h-2 origin-center rounded-full",
                selected === index ? "w-8 bg-fg" : "w-2 bg-fg/30 hover:bg-fg/60",
              )}
            />
          ))}
        </div>
      </div>
    </>
  );
}
