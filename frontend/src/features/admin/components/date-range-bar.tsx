"use client";

import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { JALALI_MONTH_NAMES, jalaliParts, presetLabels, type RangePresetId } from "@/features/admin/lib/jalali";
import { granularityLabels, type Granularity, type RangeState } from "@/features/admin/lib/range";

interface DateRangeBarProps {
  value: RangeState;
  onChange: (value: RangeState) => void;
  showGranularity?: boolean;
}

const select = "h-9 rounded-lg border border-border bg-surface px-2 text-sm outline-none focus:border-primary";

function JalaliInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [year = 0, month = 1, day = 1] = value.split("-").map(Number);
  const currentYear = jalaliParts(new Date()).year;
  const set = (next: { year?: number; month?: number; day?: number }) => {
    const y = next.year ?? year, m = next.month ?? month, d = next.day ?? day;
    onChange(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  };
  return (
    <fieldset className="flex items-center gap-1.5">
      <legend className="sr-only">{label}</legend>
      <span className="text-xs text-fg-muted">{label}</span>
      <select aria-label={`${label} - سال`} className={select} value={year} onChange={(e) => set({ year: Number(e.target.value) })}>
        {Array.from({ length: 6 }, (_, i) => currentYear - 4 + i).map((y) => <option key={y} value={y}>{formatNumber(y).replace(/٬/g, "")}</option>)}
      </select>
      <select aria-label={`${label} - ماه`} className={select} value={month} onChange={(e) => set({ month: Number(e.target.value) })}>
        {JALALI_MONTH_NAMES.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
      </select>
      <select aria-label={`${label} - روز`} className={select} value={day} onChange={(e) => set({ day: Number(e.target.value) })}>
        {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{formatNumber(d)}</option>)}
      </select>
    </fieldset>
  );
}

/** Preset chips, optional Jalali custom range and grouping selector. */
export function DateRangeBar({ value, onChange, showGranularity }: DateRangeBarProps) {
  const chip = "transition-smooth rounded-full px-3 py-1.5 text-xs";
  return (
    <div className="mb-4 flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-3">
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(presetLabels) as RangePresetId[]).map((id) => (
          <button key={id} type="button" onClick={() => onChange({ ...value, preset: id })} className={cn(chip, value.preset === id ? "bg-primary text-primary-fg" : "bg-surface-sunken text-fg-muted hover:text-fg")}>
            {presetLabels[id]}
          </button>
        ))}
        <button type="button" onClick={() => onChange({ ...value, preset: "custom" })} className={cn(chip, value.preset === "custom" ? "bg-primary text-primary-fg" : "bg-surface-sunken text-fg-muted hover:text-fg")}>بازه دلخواه</button>
      </div>
      {value.preset === "custom" && (
        <div className="flex flex-wrap items-center gap-4">
          <JalaliInput label="از" value={value.startJ} onChange={(startJ) => onChange({ ...value, startJ })} />
          <JalaliInput label="تا" value={value.endJ} onChange={(endJ) => onChange({ ...value, endJ })} />
        </div>
      )}
      {showGranularity && (
        <label className="flex items-center gap-2 text-xs text-fg-muted">
          زیربازه‌ها:
          <select value={value.granularity} onChange={(e) => onChange({ ...value, granularity: e.target.value as Granularity })} className={select}>
            {(Object.keys(granularityLabels) as Granularity[]).map((g) => <option key={g} value={g}>{granularityLabels[g]}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}
