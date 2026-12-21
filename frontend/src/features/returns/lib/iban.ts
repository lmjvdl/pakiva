const IBAN_PATTERN = /^IR\d{24}$/;

/** Upper-case an IBAN and drop spaces and dashes. */
export const normalizeIban = (value: string): string => value.replace(/[\s-]/g, "").toUpperCase();

/** Iranian IBAN: IR + 24 ASCII digits whose ISO 7064 mod-97 check equals 1 (the backend re-checks). */
export function isValidIban(value: string): boolean {
  const iban = normalizeIban(value);
  if (!IBAN_PATTERN.test(iban)) return false;
  const numeric = [...(iban.slice(4) + iban.slice(0, 4))].map((char) => parseInt(char, 36)).join("");
  let remainder = 0;
  for (const digit of numeric) remainder = (remainder * 10 + Number(digit)) % 97;
  return remainder === 1;
}
