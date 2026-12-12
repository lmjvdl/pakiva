"use client";

import type { ComponentProps } from "react";

import { normalizeNumeric } from "@/lib/numeric";

import { StepperField, stepKeyHandler } from "./stepper-field";

interface NumericInputProps extends Omit<ComponentProps<"input">, "value" | "onChange" | "type" | "dir" | "step" | "min" | "max"> {
  value: string;
  /** Receives the value with ASCII digits and "." as the decimal mark. */
  onValueChange: (value: string) => void;
  /** Allow a decimal fraction (default: integers only keyboard hint). */
  decimal?: boolean;
  /** Amount added or removed by the arrows and ArrowUp/ArrowDown (default 1). */
  step?: number;
  min?: number;
  max?: number;
  /** Show the arrows and step with ArrowUp/ArrowDown (default true); turn off for identifiers such as phone numbers. */
  stepper?: boolean;
}

/** Plain numeric field that accepts Persian, Arabic and Latin digits, reports ASCII and steps with arrows or keys. */
export function NumericInput({ value, onValueChange, decimal = false, step = 1, min, max, stepper = true, onKeyDown, ...rest }: NumericInputProps) {
  const options = { step, min, max };
  const interactive = stepper && !rest.disabled && !rest.readOnly;
  return (
    <StepperField value={value} options={options} disabled={!interactive} onStep={onValueChange}>
      <input
        {...rest}
        type="text"
        inputMode={decimal ? "decimal" : "numeric"}
        dir="ltr"
        autoComplete="off"
        value={value}
        style={interactive ? { paddingRight: "1.75rem", ...rest.style } : rest.style}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (interactive && !event.defaultPrevented) stepKeyHandler(value, options, onValueChange)(event);
        }}
        onChange={(event) => onValueChange(normalizeNumeric(event.target.value))}
      />
    </StepperField>
  );
}
