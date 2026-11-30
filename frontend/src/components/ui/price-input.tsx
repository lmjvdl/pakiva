"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";

import { caretForDigits, digitsBefore, groupDigits, toDigits } from "@/lib/price-input";

interface PriceInputProps extends Omit<ComponentProps<"input">, "value" | "onChange" | "type" | "inputMode" | "dir"> {
  /** Raw digits (no separators), e.g. "1250000". */
  value: string;
  onValueChange: (digits: string) => void;
}

/** Numeric input that shows thousands separators while typing and reports raw digits. */
export function PriceInput({ value, onValueChange, ...rest }: PriceInputProps) {
  const ref = useRef<HTMLInputElement>(null);
  const caretDigits = useRef<number | null>(null);
  const display = groupDigits(toDigits(value));

  useLayoutEffect(() => {
    const input = ref.current;
    if (!input || caretDigits.current === null || document.activeElement !== input) return;
    const position = caretForDigits(display, caretDigits.current);
    input.setSelectionRange(position, position);
    caretDigits.current = null;
  }, [display]);

  return (
    <input
      {...rest}
      ref={ref}
      type="text"
      inputMode="numeric"
      dir="ltr"
      autoComplete="off"
      value={display}
      onChange={(event) => {
        const { value: typed, selectionStart } = event.target;
        caretDigits.current = digitsBefore(typed, selectionStart ?? typed.length);
        onValueChange(toDigits(typed));
      }}
    />
  );
}
