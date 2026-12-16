import { RotateCcw, ShieldAlert } from "lucide-react";
import Link from "next/link";

import { formatNumber } from "@/lib/format";

interface ProductReturnNoteProps {
  returnable: boolean;
  windowDays: number;
  enabled: boolean;
}

/** One line under the buy box: the return guarantee (or that this product cannot be returned), linking to the rules. */
export function ProductReturnNote({ returnable, windowDays, enabled }: ProductReturnNoteProps) {
  if (!enabled) return null;
  const Icon = returnable ? RotateCcw : ShieldAlert;
  return (
    <Link href="/return-policy" className="transition-smooth flex items-center gap-2 rounded-card border border-border bg-surface-raised p-3 text-xs hover:shadow-card">
      <Icon className={returnable ? "size-5 shrink-0 text-primary" : "size-5 shrink-0 text-warning"} aria-hidden />
      <span>{returnable ? `در صورت شکستگی یا خرابی هنگام باز کردن بسته، تا ${formatNumber(windowDays)} روز پس از تحویل مرجوع می‌شود` : "این کالا مشمول مرجوعی نمی‌شود"}</span>
    </Link>
  );
}
