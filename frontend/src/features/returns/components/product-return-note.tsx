import { RotateCcw } from "lucide-react";
import Link from "next/link";

import { formatNumber } from "@/lib/format";

interface ProductReturnNoteProps {
  returnable: boolean;
  windowDays: number;
  enabled: boolean;
}

/** One line under the buy box: the return guarantee, linking to the rules. Renders nothing for products that cannot be returned. */
export function ProductReturnNote({ returnable, windowDays, enabled }: ProductReturnNoteProps) {
  if (!enabled || !returnable) return null;
  return (
    <Link href="/return-policy" className="transition-smooth flex items-center gap-2 rounded-card border border-border bg-surface-raised p-3 text-xs hover:shadow-card">
      <RotateCcw className="size-5 shrink-0 text-primary" aria-hidden />
      <span>{`در صورت شکستگی یا خرابی هنگام باز کردن بسته، تا ${formatNumber(windowDays)} روز پس از تحویل مرجوع می‌شود`}</span>
    </Link>
  );
}
