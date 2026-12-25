import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

interface StatCardProps {
  label: string;
  value: string;
  /** Percent change versus the previous period (null when not comparable). */
  delta?: number | null;
  hint?: string;
}

/** Percent change versus the previous period; nothing when the two cannot be compared. */
export function Delta({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) return null;
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownLeft;
  return (
    <span title="نسبت به بازه‌ی قبل" className={cn("inline-flex items-center gap-0.5 text-xs font-medium tracking-normal", up ? "text-success" : "text-danger")}>
      <Icon aria-hidden className="size-3" />
      <span className="sr-only">{up ? "افزایش" : "کاهش"}</span>
      <span dir="ltr">{formatNumber(Math.abs(value))}٪</span>
    </span>
  );
}

/** KPI tile with an optional change indicator. */
export function StatCard({ label, value, delta, hint }: StatCardProps) {
  return (
    <div className="rounded-card border border-border bg-surface-raised p-4">
      <p className="text-xs text-fg-muted">{label}</p>
      <p className="mt-2 text-xl font-black">{value}</p>
      <div className="mt-1 flex items-center gap-2 text-xs">
        <Delta value={delta} />
        {hint && <span className="text-fg-muted">{hint}</span>}
      </div>
    </div>
  );
}
