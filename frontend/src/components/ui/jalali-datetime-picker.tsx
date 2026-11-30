"use client";

import { X } from "lucide-react";

import { formatNumber } from "@/lib/format";
import { gregorianToJalali, JALALI_MONTHS, jalaliMonthLength, jalaliToGregorian } from "@/lib/jalali-calendar";

interface JalaliDateTimePickerProps {
  id?: string;
  /** Gregorian local value in `YYYY-MM-DDTHH:mm` form, or "" when empty. */
  value: string;
  onChange: (value: string) => void;
  /** Hide the time selectors and keep midnight. */
  dateOnly?: boolean;
}

interface Picked {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const pad = (n: number) => String(n).padStart(2, "0");
const select = "h-10 min-w-0 flex-1 rounded-xl border border-border bg-surface px-2 text-sm outline-none transition-smooth focus:border-primary";
const digits = (n: number) => formatNumber(n).replace(/٬/g, "");

function parse(value: string): Picked | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) return null;
  const [, gy, gm, gd, hour, minute] = match.map(Number) as [number, number, number, number, number, number];
  return { ...gregorianToJalali(gy, gm, gd), hour, minute };
}

function serialize(picked: Picked): string {
  const day = Math.min(picked.day, jalaliMonthLength(picked.year, picked.month));
  const g = jalaliToGregorian({ year: picked.year, month: picked.month, day });
  return `${g.year}-${pad(g.month)}-${pad(g.day)}T${pad(picked.hour)}:${pad(picked.minute)}`;
}

function today(): Picked {
  const now = new Date();
  return { ...gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate()), hour: 0, minute: 0 };
}

/** Jalali (Persian calendar) date and time picker built from selects; the form value stays a Gregorian local string. */
export function JalaliDateTimePicker({ id, value, onChange, dateOnly }: JalaliDateTimePickerProps) {
  const picked = parse(value);
  const base = picked ?? today();
  const set = (patch: Partial<Picked>) => onChange(serialize({ ...base, ...patch }));
  const years = Array.from({ length: 12 }, (_, i) => today().year - 1 + i);
  if (picked && !years.includes(picked.year)) years.push(picked.year);
  years.sort((a, b) => a - b);
  const placeholder = picked ? null : <option value="">—</option>;
  return (
    <div className="flex items-center gap-2" dir="rtl">
      <div id={id} role="group" className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <select aria-label="روز" className={select} value={picked?.day ?? ""} onChange={(e) => set({ day: Number(e.target.value) })}>
          {placeholder}
          {Array.from({ length: jalaliMonthLength(base.year, base.month) }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{formatNumber(d)}</option>)}
        </select>
        <select aria-label="ماه" className={select} value={picked?.month ?? ""} onChange={(e) => set({ month: Number(e.target.value) })}>
          {placeholder}
          {JALALI_MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
        </select>
        <select aria-label="سال" className={select} value={picked?.year ?? ""} onChange={(e) => set({ year: Number(e.target.value) })}>
          {placeholder}
          {years.map((y) => <option key={y} value={y}>{digits(y)}</option>)}
        </select>
        {!dateOnly && (
          <>
            <select aria-label="ساعت" className={select} value={picked?.hour ?? ""} onChange={(e) => set({ hour: Number(e.target.value) })}>
              {placeholder}
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{formatNumber(h).padStart(2, "۰")}</option>)}
            </select>
            <select aria-label="دقیقه" className={select} value={picked?.minute ?? ""} onChange={(e) => set({ minute: Number(e.target.value) })}>
              {placeholder}
              {Array.from({ length: 60 }, (_, m) => <option key={m} value={m}>{formatNumber(m).padStart(2, "۰")}</option>)}
            </select>
          </>
        )}
      </div>
      {picked && (
        <button type="button" aria-label="پاک کردن تاریخ" onClick={() => onChange("")} className="transition-smooth flex size-10 shrink-0 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg">
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
