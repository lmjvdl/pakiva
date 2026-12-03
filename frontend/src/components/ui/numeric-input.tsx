"use client";

import type { ComponentProps } from "react";

import { normalizeNumeric } from "@/lib/numeric";

interface NumericInputProps extends Omit<ComponentProps<"input">, "value" | "onChange" | "type" | "dir"> {
  value: string;
  /** Receives the value with ASCII digits and "." as the decimal mark. */
  onValueChange: (value: string) => void;
  /** Allow a decimal fraction (default: integers only keyboard hint). */
  decimal?: boolean;
}

/** Plain numeric field that accepts Persian, Arabic and Latin digits and reports ASCII. */
export function NumericInput({ value, onValueChange, decimal = false, ...rest }: NumericInputProps) {
  return (
    <input
      {...rest}
      type="text"
      inputMode={decimal ? "decimal" : "numeric"}
      dir="ltr"
      autoComplete="off"
      value={value}
      onChange={(event) => onValueChange(normalizeNumeric(event.target.value))}
    />
  );
}
