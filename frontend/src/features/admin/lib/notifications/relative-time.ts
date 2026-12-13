import { toPersianDigits } from "@/lib/format";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Short Persian "time ago" label; older than a day falls back to the caller's absolute format. */
export function relativeTime(iso: string, now: number = Date.now()): string | null {
  const diff = Math.max(0, now - new Date(iso).getTime());
  if (diff < MINUTE) return "هم‌اکنون";
  if (diff < HOUR) return `${toPersianDigits(String(Math.floor(diff / MINUTE)))} دقیقه پیش`;
  if (diff < DAY) return `${toPersianDigits(String(Math.floor(diff / HOUR)))} ساعت پیش`;
  return null;
}

/** Day bucket used to group the feed: today, yesterday, or the Jalali date. */
export function dayLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const startOfDay = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY);
  if (days <= 0) return "امروز";
  if (days === 1) return "دیروز";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "long", day: "numeric" }).format(date);
}
