const ONES = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه", "ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده"];
const TENS = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
const HUNDREDS = ["", "صد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
const SCALES = ["", "هزار", "میلیون", "میلیارد", "تریلیون"];

const AND = " و ";

function belowThousand(n: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (hundreds > 0) parts.push(HUNDREDS[hundreds] ?? "");
  if (rest >= 20) {
    parts.push(TENS[Math.floor(rest / 10)] ?? "");
    if (rest % 10 > 0) parts.push(ONES[rest % 10] ?? "");
  } else if (rest > 0) {
    parts.push(ONES[rest] ?? "");
  }
  return parts.join(AND);
}

/** Persian words for a non-negative integer, e.g. 12500 → «دوازده هزار و پانصد». */
export function numberToPersianWords(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0) return "";
  if (value === 0) return "صفر";
  const groups: string[] = [];
  let rest = value;
  for (let scale = 0; rest > 0; scale += 1) {
    const chunk = rest % 1000;
    rest = Math.floor(rest / 1000);
    if (chunk > 0) groups.unshift(`${belowThousand(chunk)}${SCALES[scale] ? ` ${SCALES[scale]}` : ""}`);
  }
  return groups.join(AND);
}

/** «… تومان» in words. */
export const tomanInWords = (value: number): string => `${numberToPersianWords(value)} تومان`;
