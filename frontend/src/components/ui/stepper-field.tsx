"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";

import { stepNumeric, type StepOptions } from "@/lib/numeric";

const ARROW_BUTTON =
  "flex h-1/2 w-6 items-center justify-center text-fg-muted transition-colors hover:text-fg disabled:opacity-30";

interface StepperFieldProps {
  value: string;
  options: StepOptions;
  disabled?: boolean;
  onStep: (next: string) => void;
  children: ReactNode;
}

/** Wraps a numeric input with inline up/down arrows. */
export function StepperField({ value, options, disabled, onStep, children }: StepperFieldProps) {
  const step = (direction: 1 | -1) => onStep(stepNumeric(value, direction, options));
  return (
    <span className="relative inline-block max-w-full has-[input.w-full]:block">
      {children}
      {!disabled && (
        <span className="absolute inset-y-px right-px flex flex-col overflow-hidden rounded-e-[inherit]">
          <button type="button" tabIndex={-1} aria-label="افزایش" onClick={() => step(1)} className={ARROW_BUTTON}>
            <ChevronUp className="size-3.5" />
          </button>
          <button type="button" tabIndex={-1} aria-label="کاهش" onClick={() => step(-1)} className={ARROW_BUTTON}>
            <ChevronDown className="size-3.5" />
          </button>
        </span>
      )}
    </span>
  );
}

/** Build an onKeyDown that steps with ArrowUp/ArrowDown. */
export function stepKeyHandler(value: string, options: StepOptions, onStep: (next: string) => void) {
  return (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    onStep(stepNumeric(value, event.key === "ArrowUp" ? 1 : -1, options));
  };
}
