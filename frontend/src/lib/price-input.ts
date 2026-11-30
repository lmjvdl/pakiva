const PERSIAN_ZERO = 0x06f0;
const ARABIC_ZERO = 0x0660;

/** Convert Persian/Arabic digits to ASCII and drop every non-digit character. */
export function toDigits(text: string): string {
  return text
    .replace(/[۰-۹]/g, (char) => String(char.charCodeAt(0) - PERSIAN_ZERO))
    .replace(/[٠-٩]/g, (char) => String(char.charCodeAt(0) - ARABIC_ZERO))
    .replace(/\D/g, "");
}

/** Group a digit string in threes: "1250000" -> "1,250,000". */
export function groupDigits(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Number of digits that appear before `caret` in `text`. */
export function digitsBefore(text: string, caret: number): number {
  return toDigits(text.slice(0, caret)).length;
}

/** Caret position in a grouped string that sits after `digitCount` digits. */
export function caretForDigits(grouped: string, digitCount: number): number {
  if (digitCount <= 0) return 0;
  let seen = 0;
  for (let index = 0; index < grouped.length; index += 1) {
    if (/\d/.test(grouped[index] ?? "")) seen += 1;
    if (seen === digitCount) return index + 1;
  }
  return grouped.length;
}
