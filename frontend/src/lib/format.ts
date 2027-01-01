/** All dates are shown in Iran time so server and browser renders agree. */
const TEHRAN = "Asia/Tehran";

const numberFormat = new Intl.NumberFormat("fa-IR");

/** Format a number with Persian digits and grouping. */
export const formatNumber = (value: number): string => numberFormat.format(value);

const compactFormat = new Intl.NumberFormat("fa-IR", { notation: "compact", maximumFractionDigits: 1 });

/** Short form for chart axes, e.g. «۱۲ میلیون». */
export const formatCompact = (value: number): string => compactFormat.format(value);

/** Replaces ASCII digits with Persian digits (keeps leading zeros, unlike number formatting). */
export const toPersianDigits = (value: string): string => value.replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)] ?? digit);

/** Format an integer Toman amount for display. */
export const formatToman = (value: number): string => `${formatNumber(value)} تومان`;

/** Rial amount for machine-readable markup: ISO 4217 has no Toman, so structured data uses IRR. */
export const tomanToRial = (value: number): number => value * 10;

const dateFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TEHRAN });

/** Format an ISO timestamp as a Jalali date and time. */
export const formatDateTime = (iso: string): string => dateFormat.format(new Date(iso));

const dayFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "long", day: "numeric", timeZone: TEHRAN });
const timeFormat = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit", timeZone: TEHRAN });

/** Jalali calendar day, e.g. «۱۵ آبان ۱۴۰۵». */
export const formatDay = (iso: string): string => dayFormat.format(new Date(iso));

/** Local time of day with Persian digits. */
export const formatTime = (iso: string): string => timeFormat.format(new Date(iso));

/** Human file size in Persian digits (KB/MB). */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${formatNumber(Math.max(1, Math.round(bytes / 1024)))} کیلوبایت`;
  return `${formatNumber(Math.round((bytes / (1024 * 1024)) * 10) / 10)} مگابایت`;
}
