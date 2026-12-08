import { Star } from "lucide-react";

import { cn } from "@/lib/cn";
import { toPersianDigits } from "@/lib/format";
import { strings } from "@/lib/strings";

const STAR_COUNT = 5;

/** Share (0..1) of star number `index` (1-based) that is filled for a fractional rating. */
export const starFill = (value: number, index: number): number => Math.min(1, Math.max(0, value - (index - 1)));

interface StarRatingProps {
  value: number;
  className?: string;
  /** Icon size classes; defaults to a compact inline size. */
  size?: string;
}

/** Read-only star row (right-to-left fill) with a screen-reader label. */
export function StarRating({ value, className, size = "size-4" }: StarRatingProps) {
  const label = `${toPersianDigits(String(value))} ${strings.outOf} ${strings.stars}`;
  return (
    <span role="img" aria-label={label} className={cn("inline-flex items-center gap-0.5", className)}>
      {Array.from({ length: STAR_COUNT }, (_, i) => (
        <span key={i} aria-hidden className={cn("relative inline-block", size)}>
          <Star className={cn("absolute inset-0 size-full fill-current text-border")} />
          <Star
            className="absolute inset-0 size-full fill-current text-warning"
            style={{ clipPath: `inset(0 0 0 ${(1 - starFill(value, i + 1)) * 100}%)` }}
          />
        </span>
      ))}
    </span>
  );
}
