"use client";

import { Minus, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { PriceInput } from "@/components/ui/price-input";
import { formatNumber, formatRial } from "@/lib/format";

interface CounterUnitRowProps {
  /** Color name with its swatch, or the product itself when it has no colors. */
  label: ReactNode;
  stock: number;
  /** Current storefront price; it is used unless the seller types another one. */
  price: number;
  /** Resolves true when the sale was recorded. `unitPrice` is only set when the seller changed the price. */
  onSell: (quantity: number, unitPrice: number | null) => Promise<boolean>;
}

/** One sellable unit: stock, quantity stepper (default 1), the price it sells at, and a big "sold" button. */
export function CounterUnitRow({ label, stock, price, onSell }: CounterUnitRowProps) {
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [custom, setCustom] = useState<string | null>(null);
  const amount = Math.min(quantity, Math.max(stock, 1));
  const unitPrice = custom !== null && custom !== "" && Number(custom) !== price ? Number(custom) : null;
  const sell = async () => {
    setBusy(true);
    const done = await onSell(amount, unitPrice);
    setBusy(false);
    if (done) {
      setQuantity(1);
      setCustom(null);
    }
  };
  return (
    <li className="grid grid-cols-1 gap-2 rounded-2xl bg-surface-sunken p-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex min-w-32 flex-1 items-center gap-2 text-base font-medium">{label}</span>
        <span className="text-center leading-tight"><b className="block text-2xl">{formatNumber(stock)}</b><span className="text-xs text-fg-muted">موجود</span></span>
        <span className="flex items-center gap-1" role="group" aria-label="تعداد فروخته‌شده">
          <button type="button" aria-label="کمتر" disabled={amount <= 1} onClick={() => setQuantity(amount - 1)} className="grid size-11 place-items-center rounded-xl border border-border bg-surface-raised disabled:opacity-30"><Minus className="size-5" /></button>
          <b className="w-8 text-center text-lg" aria-live="polite">{formatNumber(amount)}</b>
          <button type="button" aria-label="بیشتر" disabled={amount >= stock} onClick={() => setQuantity(amount + 1)} className="grid size-11 place-items-center rounded-xl border border-border bg-surface-raised disabled:opacity-30"><Plus className="size-5" /></button>
        </span>
        <Button className="h-12 min-w-28 text-base" disabled={stock === 0 || busy} onClick={() => void sell()}>{stock === 0 ? "ناموجود" : "فروختم"}</Button>
      </div>
      {custom === null ? (
        <p className="text-xs text-fg-muted">قیمت فروش: <b className="text-fg">{formatRial(price)}</b>{" "}
          <button type="button" onClick={() => setCustom(String(price))} className="text-primary-ink underline">تغییر قیمت</button>
        </p>
      ) : (
        <div className="flex items-center gap-2 text-xs text-fg-muted">
          <span>قیمت فروش هر عدد (ریال)</span>
          <PriceInput aria-label="قیمت فروش هر عدد (ریال)" value={custom} onValueChange={setCustom} className="h-10 w-40 rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary" />
          <button type="button" onClick={() => setCustom(null)} className="underline">قیمت سایت</button>
        </div>
      )}
    </li>
  );
}
