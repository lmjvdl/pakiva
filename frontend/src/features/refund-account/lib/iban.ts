import { toAsciiDigits } from "@/features/auth/schemas";

const IBAN_PATTERN = /^IR\d{24}$/;

/** Banks by the three digits that follow the check digits. */
const BANKS: Record<string, string> = {
  "010": "مرکزی", "011": "صنعت و معدن", "012": "ملت", "013": "رفاه کارگران", "014": "مسکن", "015": "سپه", "016": "کشاورزی", "017": "ملی",
  "018": "تجارت", "019": "صادرات", "020": "توسعه صادرات", "021": "پست‌بانک", "022": "توسعه تعاون", "053": "کارآفرین", "054": "پارسیان",
  "055": "اقتصاد نوین", "056": "سامان", "057": "پاسارگاد", "058": "سرمایه", "059": "سینا", "060": "مهر ایران", "061": "شهر", "062": "آینده",
  "064": "گردشگری", "066": "دی", "069": "ایران زمین", "070": "رسالت", "078": "خاورمیانه",
};

/** Upper-case an IBAN, drop spaces and dashes, accept Persian digits and add the IR prefix when only the digits were typed. */
export const normalizeIban = (value: string): string => {
  const iban = toAsciiDigits(value).replace(/[\s-]/g, "").toUpperCase();
  return /^\d{24}$/.test(iban) ? `IR${iban}` : iban;
};

/** Iranian IBAN: IR + 24 ASCII digits whose ISO 7064 mod-97 check equals 1 (the backend re-checks). */
export function isValidIban(value: string): boolean {
  const iban = normalizeIban(value);
  if (!IBAN_PATTERN.test(iban)) return false;
  const numeric = [...(iban.slice(4) + iban.slice(0, 4))].map((char) => parseInt(char, 36)).join("");
  let remainder = 0;
  for (const digit of numeric) remainder = (remainder * 10 + Number(digit)) % 97;
  return remainder === 1;
}

/** Name of the bank a valid IBAN belongs to, so the customer sees they typed the right account; empty when unknown. */
export const bankOfIban = (value: string): string => (isValidIban(value) ? (BANKS[normalizeIban(value).slice(4, 7)] ?? "") : "");
