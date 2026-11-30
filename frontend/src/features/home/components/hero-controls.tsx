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
      <button type="button" aria-label="اسلاید قبلی" onClick={onPrev} className={cn(arrow, "absolute end-4 top-1/2 -translate-y-1/2")}>
        <ChevronRight className="size-5" />
      </button>
      <button type="button" aria-label="اسلاید بعدی" onClick={onNext} className={cn(arrow, "absolute start-4 top-1/2 -translate-y-1/2")}>
        <ChevronLeft className="size-5" />
      </button>
      <div className="absolute inset-x-0 bottom-4 flex justify-center">
        <div className="flex items-center gap-1.5 rounded-full bg-glass px-3 py-2 backdrop-blur-md">
          {labels.map((label, index) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              aria-current={selected === index}
              onClick={() => onSelect(index)}
              className={cn(
                "transition-smooth h-2 origin-center rounded-full",
                selected === index ? "w-7 bg-primary" : "w-2 bg-fg-muted/50 hover:bg-fg-muted",
              )}
            />
          ))}
        </div>
      </div>
    </>
  );
}
