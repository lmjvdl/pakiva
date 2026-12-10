"use client";

import { Minus, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";

interface CounterUnitRowProps {
  /** Color name with its swatch, or the product itself when it has no colors. */
  label: ReactNode;
  stock: number;
  /** Resolves true when the sale was recorded. */
  onSell: (quantity: number) => Promise<boolean>;
}

/** One sellable unit: current stock, a quantity stepper (default 1) and a big "sold" button. */
export function CounterUnitRow({ label, stock, onSell }: CounterUnitRowProps) {
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const amount = Math.min(quantity, Math.max(stock, 1));
  const sell = async () => {
    setBusy(true);
    const done = await onSell(amount);
    setBusy(false);
    if (done) setQuantity(1);
  };
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface-sunken p-3">
      <span className="flex min-w-32 flex-1 items-center gap-2 text-base font-medium">{label}</span>
      <span className="text-center leading-tight"><b className="block text-2xl">{formatNumber(stock)}</b><span className="text-xs text-fg-muted">موجود</span></span>
      <span className="flex items-center gap-1" role="group" aria-label="تعداد فروخته‌شده">
        <button type="button" aria-label="کمتر" disabled={amount <= 1} onClick={() => setQuantity(amount - 1)} className="grid size-11 place-items-center rounded-xl border border-border bg-surface-raised disabled:opacity-30"><Minus className="size-5" /></button>
        <b className="w-8 text-center text-lg" aria-live="polite">{formatNumber(amount)}</b>
        <button type="button" aria-label="بیشتر" disabled={amount >= stock} onClick={() => setQuantity(amount + 1)} className="grid size-11 place-items-center rounded-xl border border-border bg-surface-raised disabled:opacity-30"><Plus className="size-5" /></button>
      </span>
      <Button className="h-12 min-w-28 text-base" disabled={stock === 0 || busy} onClick={() => void sell()}>{stock === 0 ? "ناموجود" : "فروختم"}</Button>
    </li>
  );
}
