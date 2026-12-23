import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export interface Choice {
  value: string;
  label: string;
  available: boolean;
  icon?: ReactNode;
}

interface ChoiceChipsProps {
  /** What is being chosen, e.g. the color or the size. */
  title: string;
  choices: Choice[];
  value: string | null;
  /** Shown beside the title until something is chosen. */
  placeholder: string;
  onChange: (value: string) => void;
}

/** One question of the purchase box answered by tapping a chip; sold-out choices are struck through and cannot be picked. */
export function ChoiceChips({ title, choices, value, placeholder, onChange }: ChoiceChipsProps) {
  return (
    <div role="radiogroup" aria-label={title} className="flex flex-col gap-2">
      <p className="flex items-center gap-2 text-sm">
        <span className="text-fg-muted">{title}:</span>
        <span className="font-bold">{choices.find((choice) => choice.value === value)?.label ?? placeholder}</span>
      </p>
      <ul className="flex flex-wrap gap-2">
        {choices.map((choice) => {
          const active = choice.value === value;
          return (
            <li key={choice.value}>
              <button
                type="button"
                role="radio"
                aria-checked={active}
                disabled={!choice.available}
                onClick={() => onChange(choice.value)}
                className={cn(
                  "transition-smooth flex min-h-10 items-center gap-1.5 rounded-xl border px-2.5 text-xs",
                  active ? "border-primary bg-primary-soft font-bold ring-2 ring-primary" : "border-border bg-surface hover:border-primary",
                  !choice.available && "cursor-not-allowed opacity-50",
                )}
              >
                {choice.icon}
                <span className={cn(!choice.available && "line-through")}>{choice.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
