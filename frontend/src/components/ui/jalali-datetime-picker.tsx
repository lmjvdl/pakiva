"use client";

import { CalendarDays, ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";

import { NumericInput } from "@/components/ui/numeric-input";
import { Popover } from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { formatNumber, toPersianDigits } from "@/lib/format";
import { gregorianToJalali, JALALI_MONTHS, jalaliMonthLength, jalaliToGregorian } from "@/lib/jalali-calendar";

interface JalaliDateTimePickerProps {
  id?: string;
  /** Gregorian local value in `YYYY-MM-DDTHH:mm` form, or "" when empty. */
  value: string;
  onChange: (value: string) => void;
  /** Hide the time controls and keep midnight. */
  dateOnly?: boolean;
  placeholder?: string;
}

interface Picked {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"] as const;
const WEEKDAY_NAMES = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"] as const;
const YEAR_SPAN = 10;
const PANEL_WIDTH = 336;
const pad = (n: number) => String(n).padStart(2, "0");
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

function now(): Picked {
  const d = new Date();
  return { ...gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate()), hour: d.getHours(), minute: d.getMinutes() };
}

/** Index of the Jalali date's weekday, Saturday = 0. */
function weekdayIndex(year: number, month: number, day: number): number {
  const g = jalaliToGregorian({ year, month, day });
  return (new Date(Date.UTC(g.year, g.month - 1, g.day)).getUTCDay() + 1) % 7;
}

/** Add whole days to a Jalali date through the Gregorian calendar. */
function addDays(from: Picked, days: number): Picked {
  const g = jalaliToGregorian(from);
  const d = new Date(Date.UTC(g.year, g.month - 1, g.day + days));
  return { ...from, ...gregorianToJalali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()) };
}

const label = (p: Picked, dateOnly?: boolean) => {
  const date = `${WEEKDAY_NAMES[weekdayIndex(p.year, p.month, p.day)]} ${digits(p.day)} ${JALALI_MONTHS[p.month - 1]} ${digits(p.year)}`;
  return dateOnly ? date : `${date} — ${toPersianDigits(`${pad(p.hour)}:${pad(p.minute)}`)}`;
};

function Stepper({ name, value, max, onChange }: { name: string; value: number; max: number; onChange: (value: number) => void }) {
  const wrap = (n: number) => (n + max + 1) % (max + 1);
  const button = "grid size-10 place-items-center rounded-xl border border-border bg-surface hover:bg-surface-sunken sm:size-9";
  return (
    <div className="flex items-center gap-1" role="group" aria-label={name}>
      <button type="button" aria-label={`${name} +`} onClick={() => onChange(wrap(value + 1))} className={button}><Plus className="size-4" /></button>
      <NumericInput
        stepper={false}
        aria-label={name}
        value={toPersianDigits(pad(value))}
        onValueChange={(next) => next !== "" && onChange(Math.min(max, Number(next)))}
        onKeyDown={(event: KeyboardEvent) => {
          if (event.key === "ArrowUp") { event.preventDefault(); onChange(wrap(value + 1)); }
          if (event.key === "ArrowDown") { event.preventDefault(); onChange(wrap(value - 1)); }
        }}
        className="h-10 w-12 rounded-xl border border-border bg-surface text-center text-base outline-none focus:border-primary sm:h-9 sm:text-sm"
      />
      <button type="button" aria-label={`${name} -`} onClick={() => onChange(wrap(value - 1))} className={button}><Minus className="size-4" /></button>
    </div>
  );
}

/** Jalali date (and time) picker: a calendar popover with quick presets; the form value stays a Gregorian local string. */
export function JalaliDateTimePicker({ id, value, onChange, dateOnly, placeholder = "انتخاب تاریخ" }: JalaliDateTimePickerProps) {
  const [open, setOpen] = useState(false);
  const picked = parse(value);
  const today = now();
  const [view, setView] = useState({ year: (picked ?? today).year, month: (picked ?? today).month });
  const anchorRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const base = picked ?? { ...today, hour: dateOnly ? 0 : today.hour, minute: dateOnly ? 0 : today.minute };
  const emit = (patch: Partial<Picked>) => onChange(serialize({ ...base, ...patch }));

  const toggle = () => {
    if (!open) setView({ year: (picked ?? today).year, month: (picked ?? today).month });
    setOpen((v) => !v);
  };
  const shiftMonth = (delta: number) => {
    const index = view.year * 12 + (view.month - 1) + delta;
    setView({ year: Math.floor(index / 12), month: (index % 12) + 1 });
  };
  const pick = (day: number) => emit({ year: view.year, month: view.month, day });
  const preset = (p: Picked) => {
    onChange(serialize(p));
    setView({ year: p.year, month: p.month });
  };

  const length = jalaliMonthLength(view.year, view.month);
  const offset = weekdayIndex(view.year, view.month, 1);
  const years = Array.from({ length: YEAR_SPAN * 2 + 1 }, (_, i) => today.year - YEAR_SPAN + i);
  const isSame = (p: Picked | null, day: number) => p?.year === view.year && p.month === view.month && p.day === day;

  const onGridKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 7, ArrowUp: -7 }[event.key];
    const current = Number((event.target as HTMLElement).dataset.day);
    if (step === undefined || !current) return;
    event.preventDefault();
    const target = current + step;
    if (target < 1 || target > length) return;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${target}"]`)?.focus();
  };

  const chip = "transition-smooth min-h-9 rounded-full bg-surface-sunken px-3 text-xs text-fg-muted hover:text-fg";
  const nav = "grid size-11 place-items-center rounded-full hover:bg-surface-sunken sm:size-9";
  return (
    <div ref={anchorRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        className={cn("transition-smooth flex min-h-11 w-full items-center gap-2 rounded-xl border bg-surface px-3 text-start text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/30 sm:min-h-10", open ? "border-primary" : "border-border hover:border-fg-muted", picked && "pe-10")}
      >
        <CalendarDays aria-hidden className="size-4 shrink-0 text-fg-muted" />
        <span className={cn("min-w-0 flex-1 truncate", !picked && "text-fg-muted")}>{picked ? label(picked, dateOnly) : placeholder}</span>
      </button>
      {picked && (
        <button type="button" aria-label="پاک کردن تاریخ" onClick={() => onChange("")} className="absolute inset-y-0 end-2 my-auto grid size-8 place-items-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg"><X className="size-4" /></button>
      )}
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={anchorRef} label="انتخاب تاریخ" width={PANEL_WIDTH}>
        <div className="flex w-full min-w-0 flex-col gap-3 p-3 sm:w-full">
          <div className="flex items-center gap-1">
            <button type="button" aria-label="ماه بعد" onClick={() => shiftMonth(1)} className={nav}><ChevronRight className="size-4" /></button>
            <div className="flex flex-1 items-center justify-center gap-1 text-sm font-bold">
              <select aria-label="ماه" value={view.month} onChange={(e) => setView({ ...view, month: Number(e.target.value) })} className="cursor-pointer appearance-none rounded-lg bg-transparent px-1.5 py-1 text-center font-bold outline-none hover:bg-surface-sunken focus-visible:ring-2 focus-visible:ring-primary/30">
                {JALALI_MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
              </select>
              <select aria-label="سال" value={view.year} onChange={(e) => setView({ ...view, year: Number(e.target.value) })} className="cursor-pointer appearance-none rounded-lg bg-transparent px-1.5 py-1 text-center font-bold outline-none hover:bg-surface-sunken focus-visible:ring-2 focus-visible:ring-primary/30">
                {(years.includes(view.year) ? years : [...years, view.year].sort((a, b) => a - b)).map((y) => <option key={y} value={y}>{digits(y)}</option>)}
              </select>
            </div>
            <button type="button" aria-label="ماه قبل" onClick={() => shiftMonth(-1)} className={nav}><ChevronLeft className="size-4" /></button>
          </div>

          <div role="grid" aria-label={`${JALALI_MONTHS[view.month - 1]} ${digits(view.year)}`} ref={gridRef} onKeyDown={onGridKey} className="grid grid-cols-7 gap-y-1 text-center text-sm">
            {WEEKDAYS.map((name, i) => <span key={name} aria-label={WEEKDAY_NAMES[i]} className={cn("py-1 text-xs text-fg-muted", i === 6 && "text-danger")}>{name}</span>)}
            {Array.from({ length: offset }, (_, i) => <span key={`gap-${i}`} aria-hidden />)}
            {Array.from({ length }, (_, i) => i + 1).map((day) => {
              const selected = isSame(picked, day);
              const current = isSame(today, day);
              const friday = (offset + day - 1) % 7 === 6;
              return (
                <button
                  key={day}
                  type="button"
                  role="gridcell"
                  data-day={day}
                  aria-selected={selected}
                  aria-current={current ? "date" : undefined}
                  aria-label={`${WEEKDAY_NAMES[(offset + day - 1) % 7]} ${digits(day)} ${JALALI_MONTHS[view.month - 1]}`}
                  onClick={() => pick(day)}
                  className={cn(
                    "transition-smooth mx-auto grid h-10 w-full max-w-11 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:h-9",
                    selected ? "bg-primary font-bold text-primary-fg" : "hover:bg-surface-sunken",
                    !selected && current && "border border-primary text-primary-ink",
                    !selected && friday && "text-danger",
                  )}
                >
                  {digits(day)}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={chip} onClick={() => preset(today)}>اکنون</button>
            <button type="button" className={chip} onClick={() => preset(addDays({ ...base, hour: today.hour, minute: today.minute }, 1))}>فردا</button>
            <button type="button" className={chip} onClick={() => preset(addDays({ ...base, hour: today.hour, minute: today.minute }, 7))}>۷ روز دیگر</button>
            <button type="button" className={chip} onClick={() => preset(addDays({ ...base, hour: today.hour, minute: today.minute }, 30))}>۳۰ روز دیگر</button>
          </div>

          {!dateOnly && (
            <div className="flex flex-col items-center gap-2 border-t border-border pt-3">
              <span className="self-start text-xs text-fg-muted">ساعت</span>
              <div dir="ltr" className="flex items-center justify-center gap-2">
                <Stepper name="ساعت" value={base.hour} max={23} onChange={(hour) => emit({ hour })} />
                <span aria-hidden className="font-bold">:</span>
                <Stepper name="دقیقه" value={base.minute} max={59} onChange={(minute) => emit({ minute })} />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 border-t border-border pt-3">
            {picked && <button type="button" onClick={() => { onChange(""); setOpen(false); }} className="h-11 rounded-xl px-3 text-sm text-danger hover:bg-surface-sunken sm:h-10">پاک کردن</button>}
            <button type="button" onClick={() => { if (!picked) onChange(serialize(base)); setOpen(false); }} className="h-11 flex-1 rounded-xl bg-primary text-sm font-medium text-primary-fg hover:bg-primary-strong sm:h-10">تأیید</button>
          </div>
        </div>
      </Popover>
    </div>
  );
}
