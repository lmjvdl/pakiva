"use client";

import { Select } from "@/components/ui/select";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { JALALI_MONTH_NAMES, jalaliParts, presetLabels, type RangePresetId } from "@/features/admin/lib/jalali";
import { granularityLabels, type Granularity, type RangeState } from "@/features/admin/lib/range";

interface DateRangeBarProps {
  value: RangeState;
  onChange: (value: RangeState) => void;
  showGranularity?: boolean;
}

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
      <Select label={`${label} - سال`} size="sm" className="min-w-20" value={String(year)} onChange={(next) => set({ year: Number(next) })} options={Array.from({ length: 6 }, (_, i) => currentYear - 4 + i).map((y) => ({ value: String(y), label: formatNumber(y).replace(/٬/g, "") }))} />
      <Select label={`${label} - ماه`} size="sm" className="min-w-20" value={String(month)} onChange={(next) => set({ month: Number(next) })} options={JALALI_MONTH_NAMES.map((name, i) => ({ value: String(i + 1), label: name }))} />
      <Select label={`${label} - روز`} size="sm" className="min-w-20" value={String(day)} onChange={(next) => set({ day: Number(next) })} options={Array.from({ length: 31 }, (_, i) => i + 1).map((d) => ({ value: String(d), label: formatNumber(d) }))} />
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
        <div className="flex items-center gap-2 text-xs text-fg-muted">
          <span>زیربازه‌ها:</span>
          <Select label="زیربازه‌ها" size="sm" className="min-w-32" value={value.granularity} onChange={(next) => onChange({ ...value, granularity: next as Granularity })} options={(Object.keys(granularityLabels) as Granularity[]).map((g) => ({ value: g, label: granularityLabels[g] }))} />
        </div>
      )}
    </div>
  );
}
