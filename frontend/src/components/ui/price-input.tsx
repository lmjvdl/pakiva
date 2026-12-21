"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";

import { caretForDigits, digitsBefore, groupDigits, toDigits } from "@/lib/price-input";

import { StepperField, stepKeyHandler } from "./stepper-field";

interface PriceInputProps extends Omit<ComponentProps<"input">, "value" | "onChange" | "type" | "inputMode" | "dir" | "step" | "min" | "max"> {
  /** Raw digits (no separators), e.g. "1250000". */
  value: string;
  onValueChange: (digits: string) => void;
  /** Amount added or removed by the arrows and ArrowUp/ArrowDown (default 1000 Toman). */
  step?: number;
  min?: number;
  max?: number;
  /** Show the arrows and step with ArrowUp/ArrowDown (default false: stepping an amount rarely helps). */
  stepper?: boolean;
}

/** Numeric input that shows thousands separators while typing and reports raw digits. */
export function PriceInput({ value, onValueChange, step = 1000, min, max, stepper = false, onKeyDown, ...rest }: PriceInputProps) {
  const ref = useRef<HTMLInputElement>(null);
  const caretDigits = useRef<number | null>(null);
  const options = { step, min, max };
  const interactive = stepper && !rest.disabled && !rest.readOnly;
  const display = groupDigits(toDigits(value));

  useLayoutEffect(() => {
    const input = ref.current;
    if (!input || caretDigits.current === null || document.activeElement !== input) return;
    const position = caretForDigits(display, caretDigits.current);
    input.setSelectionRange(position, position);
    caretDigits.current = null;
  }, [display]);

  return (
    <StepperField value={toDigits(value)} options={options} disabled={!interactive} onStep={onValueChange}>
    <input
      {...rest}
      ref={ref}
      type="text"
      inputMode="numeric"
      dir="ltr"
      autoComplete="off"
      value={display}
      style={interactive ? { paddingRight: "1.75rem", ...rest.style } : rest.style}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (interactive && !event.defaultPrevented) stepKeyHandler(toDigits(value), options, onValueChange)(event);
      }}
      onChange={(event) => {
        const { value: typed, selectionStart } = event.target;
        caretDigits.current = digitsBefore(typed, selectionStart ?? typed.length);
        onValueChange(toDigits(typed));
      }}
    />
    </StepperField>
  );
}
