const partsFormat = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", { year: "numeric", month: "numeric", day: "numeric", timeZone: "UTC" });

export interface JalaliDate {
  year: number;
  month: number;
  day: number;
}

export const JALALI_MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"] as const;

/** Jalali calendar date of a Gregorian calendar day (year, 1-based month, day). */
export function gregorianToJalali(year: number, month: number, day: number): JalaliDate {
  const parts = partsFormat.formatToParts(new Date(Date.UTC(year, month - 1, day, 12)));
  const pick = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return { year: pick("year"), month: pick("month"), day: pick("day") };
}

const sameDate = (a: JalaliDate, b: JalaliDate): boolean => a.year === b.year && a.month === b.month && a.day === b.day;

/** Gregorian calendar day (year, 1-based month, day) of a Jalali date. */
export function jalaliToGregorian({ year, month, day }: JalaliDate): { year: number; month: number; day: number } {
  const dayOfYear = (month <= 6 ? (month - 1) * 31 : 186 + (month - 7) * 30) + day - 1;
  const newYear = Date.UTC(year + 621, 2, 21, 12);
  for (const shift of [0, -1, 1, -2, 2]) {
    const candidate = new Date(newYear + (dayOfYear + shift) * 86_400_000);
    const back = gregorianToJalali(candidate.getUTCFullYear(), candidate.getUTCMonth() + 1, candidate.getUTCDate());
    if (sameDate(back, { year, month, day })) return { year: candidate.getUTCFullYear(), month: candidate.getUTCMonth() + 1, day: candidate.getUTCDate() };
  }
  throw new RangeError(`Invalid Jalali date ${year}-${month}-${day}`);
}

/** Number of days (29, 30 or 31) in a Jalali month. */
export function jalaliMonthLength(year: number, month: number): number {
  for (const length of [31, 30, 29]) {
    try {
      jalaliToGregorian({ year, month, day: length });
      return length;
    } catch {
      continue;
    }
  }
  return 29;
}
