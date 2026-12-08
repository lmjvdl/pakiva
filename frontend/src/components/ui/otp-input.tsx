"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";

import { normalizeNumeric } from "@/lib/numeric";

interface OtpInputProps {
  length: number;
  value: string;
  onChange: (value: string) => void;
  /** Id of the element that labels the group. */
  labelledBy: string;
  invalid?: boolean;
  autoFocus?: boolean;
}

const cellClass =
  "h-14 w-full min-w-0 rounded-2xl border bg-surface text-center text-2xl font-bold outline-none transition-smooth focus:border-primary focus:ring-4 focus:ring-primary-soft";

/** One box per OTP digit; typing advances, Backspace goes back, pasting fills every box. */
export function OtpInput({ length, value, onChange, labelledBy, invalid = false, autoFocus = false }: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const focusCell = (index: number) => refs.current[Math.min(Math.max(index, 0), length - 1)]?.focus();

  const fill = (start: number, raw: string) => {
    const digits = normalizeNumeric(raw).replace(/\D/g, "");
    const chars = Array.from({ length }, (_, i) => value[i] ?? " ");
    if (!digits) {
      if (raw === "") chars[start] = " ";
      else return;
      onChange(chars.join("").trimEnd());
      return;
    }
    for (let i = 0; i < digits.length && start + i < length; i += 1) chars[start + i] = digits[i] ?? "";
    onChange(chars.join("").trimEnd());
    focusCell(start + digits.length);
  };

  const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !value[index]?.trim()) {
      event.preventDefault();
      fill(index - 1, "");
      focusCell(index - 1);
    } else if (event.key === "ArrowLeft") focusCell(index + 1);
    else if (event.key === "ArrowRight") focusCell(index - 1);
  };

  const onPaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    fill(index, event.clipboardData.getData("text"));
  };

  return (
    <div dir="ltr" role="group" aria-labelledby={labelledBy} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}>
      {Array.from({ length }, (_, index) => (
        <input
          key={index}
          ref={(node) => { refs.current[index] = node; }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`${index + 1}`}
          aria-invalid={invalid}
          autoFocus={autoFocus && index === 0}
          value={value[index]?.trim() ?? ""}
          onChange={(event) => fill(index, event.target.value)}
          onKeyDown={(event) => onKeyDown(index, event)}
          onPaste={(event) => onPaste(index, event)}
          onFocus={(event) => event.target.select()}
          className={`${cellClass} ${invalid ? "border-danger" : "border-border"}`}
        />
      ))}
    </div>
  );
}
