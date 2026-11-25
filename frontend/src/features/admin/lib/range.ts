import { jalaliParts, presetRange, type RangePresetId } from "@/features/admin/lib/jalali";

export type Granularity = "day" | "week" | "month" | "year";

export interface RangeState {
  preset: RangePresetId | "custom";
  granularity: Granularity;
  /** Jalali custom bounds as YYYY-MM-DD strings. */
  startJ: string;
  endJ: string;
}

export const granularityLabels: Record<Granularity, string> = { day: "روزانه", week: "هفتگی", month: "ماهانه (شمسی)", year: "سالانه (شمسی)" };

export function defaultRange(preset: RangePresetId = "30", granularity: Granularity = "day"): RangeState {
  const today = jalaliParts(new Date());
  const iso = `${today.year}-${String(today.month).padStart(2, "0")}-${String(today.day).padStart(2, "0")}`;
  return { preset, granularity, startJ: iso, endJ: iso };
}

/** Query params for the reports API. */
export function rangeParams(state: RangeState): Record<string, string> {
  if (state.preset === "custom") return { start_j: state.startJ, end_j: state.endJ, granularity: state.granularity };
  return { ...presetRange(state.preset), granularity: state.granularity };
}
