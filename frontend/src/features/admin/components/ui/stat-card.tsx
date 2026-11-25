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

/** KPI tile with an optional change indicator. */
export function StatCard({ label, value, delta, hint }: StatCardProps) {
  const up = (delta ?? 0) >= 0;
  return (
    <div className="rounded-card border border-border bg-surface-raised p-4">
      <p className="text-xs text-fg-muted">{label}</p>
      <p className="mt-2 text-xl font-black">{value}</p>
      <div className="mt-1 flex items-center gap-2 text-xs">
        {delta !== undefined && delta !== null && (
          <span className={cn("flex items-center gap-0.5 font-medium", up ? "text-success" : "text-danger")}>
            {up ? <ArrowUpRight className="size-3" /> : <ArrowDownLeft className="size-3" />}
            <span dir="ltr">{formatNumber(Math.abs(delta))}٪</span>
          </span>
        )}
        {hint && <span className="text-fg-muted">{hint}</span>}
      </div>
    </div>
  );
}
