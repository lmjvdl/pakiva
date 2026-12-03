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
