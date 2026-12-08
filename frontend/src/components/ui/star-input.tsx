"use client";

import { Star } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

import { cn } from "@/lib/cn";
import { toPersianDigits } from "@/lib/format";
import { strings } from "@/lib/strings";

interface StarInputProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
  invalid?: boolean;
}

const STARS = [1, 2, 3, 4, 5] as const;

/** Accessible 1-5 star picker (radio group: arrow keys move, click or Space selects). */
export function StarInput({ value, onChange, label, invalid }: StarInputProps) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowLeft" || event.key === "ArrowUp" ? 1 : event.key === "ArrowRight" || event.key === "ArrowDown" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    onChange(Math.min(5, Math.max(1, (value || 0) + step)));
  };

  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} onMouseLeave={() => setHover(0)} className="inline-flex items-center gap-1">
      {STARS.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${toPersianDigits(String(n))} ${strings.stars}`}
          tabIndex={value === n || (value === 0 && n === 1) ? 0 : -1}
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          className={cn(
            "transition-smooth flex size-10 items-center justify-center rounded-lg hover:scale-110 motion-reduce:hover:scale-100",
            invalid && "ring-1 ring-danger",
          )}
        >
          <Star className={cn("transition-smooth size-7 fill-current", n <= shown ? "text-warning" : "text-border")} />
        </button>
      ))}
    </div>
  );
}
