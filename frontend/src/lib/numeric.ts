const PERSIAN_ZERO = 0x06f0;
const ARABIC_ZERO = 0x0660;

/**
 * Normalize what a user typed in a numeric field: Persian/Arabic digits become ASCII,
 * the Arabic decimal mark becomes ".", the Unicode minus becomes "-" and thousands separators are dropped.
 */
export function normalizeNumeric(text: string): string {
  return text
    .replace(/[۰-۹]/g, (char) => String(char.charCodeAt(0) - PERSIAN_ZERO))
    .replace(/[٠-٩]/g, (char) => String(char.charCodeAt(0) - ARABIC_ZERO))
    .replace(/[٫]/g, ".")
    .replace(/[−–]/g, "-")
    .replace(/[٬،,\s]/g, "");
}

export interface StepOptions {
  step: number;
  min?: number;
  max?: number;
}

function decimalPlaces(value: number): number {
  const [, fraction = ""] = String(value).split(".");
  return fraction.length;
}

/** Move a numeric string one step up or down, clamped to [min, max]; an empty or invalid value counts as 0. */
export function stepNumeric(value: string, direction: 1 | -1, { step, min = 0, max }: StepOptions): string {
  const parsed = Number(value);
  const current = value.trim() === "" || Number.isNaN(parsed) ? 0 : parsed;
  const places = Math.max(decimalPlaces(current), decimalPlaces(step));
  let next = Number((current + direction * step).toFixed(places));
  next = Math.max(min, next);
  if (max !== undefined) next = Math.min(max, next);
  return String(next);
}
