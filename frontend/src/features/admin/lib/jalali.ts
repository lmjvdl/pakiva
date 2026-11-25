const partsFormat = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", { year: "numeric", month: "numeric", day: "numeric" });

export interface JalaliParts {
  year: number;
  month: number;
  day: number;
}

export function jalaliParts(date: Date): JalaliParts {
  const parts = partsFormat.formatToParts(date);
  const pick = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { year: pick("year"), month: pick("month"), day: pick("day") };
}

const addDays = (date: Date, days: number): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export const toIso = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** First day of the Jalali month containing `date`. */
export function startOfJalaliMonth(date: Date): Date {
  let cursor = date;
  while (jalaliParts(cursor).day !== 1) cursor = addDays(cursor, -1);
  return cursor;
}

export function startOfJalaliYear(date: Date): Date {
  let cursor = startOfJalaliMonth(date);
  while (jalaliParts(cursor).month !== 1) cursor = startOfJalaliMonth(addDays(cursor, -1));
  return cursor;
}

export type RangePresetId = "today" | "7" | "30" | "90" | "month" | "lastMonth" | "year";

export const presetLabels: Record<RangePresetId, string> = {
  today: "امروز", "7": "۷ روز اخیر", "30": "۳۰ روز اخیر", "90": "۹۰ روز اخیر",
  month: "این ماه", lastMonth: "ماه قبل", year: "امسال",
};

/** Gregorian ISO start/end for a preset (Jalali month/year boundaries). */
export function presetRange(id: RangePresetId, today = new Date()): { start: string; end: string } {
  const end = today;
  switch (id) {
    case "today": return { start: toIso(today), end: toIso(end) };
    case "7": return { start: toIso(addDays(today, -6)), end: toIso(end) };
    case "30": return { start: toIso(addDays(today, -29)), end: toIso(end) };
    case "90": return { start: toIso(addDays(today, -89)), end: toIso(end) };
    case "month": return { start: toIso(startOfJalaliMonth(today)), end: toIso(end) };
    case "lastMonth": {
      const thisMonth = startOfJalaliMonth(today);
      const lastDay = addDays(thisMonth, -1);
      return { start: toIso(startOfJalaliMonth(lastDay)), end: toIso(lastDay) };
    }
    case "year": return { start: toIso(startOfJalaliYear(today)), end: toIso(end) };
  }
}

export const JALALI_MONTH_NAMES = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"] as const;
