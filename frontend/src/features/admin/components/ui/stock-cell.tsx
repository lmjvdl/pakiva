"use client";

import { ChevronDown, Loader2, Minus, Plus } from "lucide-react";
import { useCallback, useRef, useState, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { ColorDot } from "@/components/ui/color-dot";
import { NumericInput } from "@/components/ui/numeric-input";
import { Popover } from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import type { Tone } from "@/features/admin/components/ui/tone-badge";

/** One sellable unit of a product: the product itself, or one of its varieties/colors. */
export interface StockUnit {
  /** Variant id; null for a product that is not divided. */
  id: number | null;
  label: string;
  colorHex?: string;
  stock: number;
}

export interface StockChange {
  id: number | null;
  delta: number;
}

interface StockCellProps {
  /** Product title, used in accessible names. */
  title: string;
  units: StockUnit[];
  /** Persist the changes together; resolves to whether they were saved (the backend explains failures). */
  onSave: (changes: StockChange[]) => Promise<boolean>;
  /** At or below this total the cell warns. */
  lowAt?: number;
}

const PANEL_WIDTH = 320;
const SHIFT_STEP = 10;
const STEP_BUTTON = "transition-smooth grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-surface hover:bg-surface-sunken disabled:opacity-40 sm:size-10";

const toneClass: Record<Extract<Tone, "neutral" | "warning" | "danger">, string> = {
  neutral: "border-border bg-surface", warning: "border-warning bg-warning/15", danger: "border-danger/50 bg-danger/10 text-danger",
};
const toneOf = (count: number, lowAt: number) => (count === 0 ? "danger" : count <= lowAt ? "warning" : "neutral");
const keyOf = (unit: StockUnit) => String(unit.id ?? "product");
const parse = (draft: string): number | null => (/^\d{1,9}$/.test(draft) ? Number(draft) : null);

function UnitEditor({ unit, draft, onChange }: { unit: StockUnit; draft: string; onChange: (draft: string) => void }) {
  const count = parse(draft);
  const step = (delta: number) => onChange(String(Math.max(0, (count ?? unit.stock) + delta)));
  const change = count === null ? 0 : count - unit.stock;
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    step((event.key === "ArrowUp" ? 1 : -1) * (event.shiftKey ? SHIFT_STEP : 1));
  };
  return (
    <li className="flex items-center justify-between gap-2 py-2">
      <span className="flex min-w-0 flex-col gap-0.5 text-sm">
        <span className="flex items-center gap-1.5">{unit.colorHex && <ColorDot hex={unit.colorHex} />}<span className="truncate">{unit.label}</span></span>
        <span className={cn("text-xs", count === null || change < 0 ? "text-danger" : change > 0 ? "text-success" : "text-fg-muted")}>
          {count === null ? "عدد وارد کنید" : change === 0 ? `فعلی: ${formatNumber(unit.stock)}` : `${formatNumber(unit.stock)} ← ${formatNumber(count)}`}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <button type="button" aria-label={`کاهش ${unit.label}`} disabled={(count ?? unit.stock) <= 0} onClick={() => step(-1)} className={STEP_BUTTON}><Minus aria-hidden className="size-4" /></button>
        <NumericInput aria-label={`موجودی ${unit.label}`} stepper={false} value={draft} onValueChange={onChange} onKeyDown={onKeyDown} onFocus={(event) => event.target.select()} className="h-11 w-16 rounded-xl border border-border bg-surface px-1 text-center text-base font-bold outline-none focus:border-primary sm:h-10" />
        <button type="button" aria-label={`افزایش ${unit.label}`} onClick={() => step(1)} className={STEP_BUTTON}><Plus aria-hidden className="size-4" /></button>
      </span>
    </li>
  );
}

/** Stock of a list row: a button with the total that opens an editor for every variety and color; one save stores them all. */
export function StockCell({ title, units, onSave, lowAt = 5 }: StockCellProps) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const total = units.reduce((sum, unit) => sum + unit.stock, 0);

  const draftOf = (unit: StockUnit) => drafts[keyOf(unit)] ?? String(unit.stock);
  const counts = units.map((unit) => ({ unit, count: parse(draftOf(unit)) }));
  const valid = counts.every(({ count }) => count !== null);
  const changes = counts.flatMap(({ unit, count }) => (count !== null && count !== unit.stock ? [{ id: unit.id, delta: count - unit.stock }] : []));
  const nextTotal = total + changes.reduce((sum, change) => sum + change.delta, 0);

  const close = useCallback(() => setOpen(false), []);
  const begin = () => {
    setDrafts({});
    setOpen(true);
  };
  const save = async () => {
    if (!valid || saving || changes.length === 0) return;
    setSaving(true);
    const saved = await onSave(changes);
    setSaving(false);
    if (!saved) return;
    setOpen(false);
    anchor.current?.focus();
  };

  return (
    <div onClick={(event) => event.stopPropagation()}>
      <button
        ref={anchor} type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={`ویرایش موجودی ${title}`} onClick={() => (open ? close() : begin())}
        className={cn("transition-smooth inline-flex h-10 min-w-20 items-center justify-between gap-2 rounded-xl border px-3 text-sm font-bold hover:border-primary", toneClass[toneOf(total, lowAt)])}
      >
        {formatNumber(total)}
        <ChevronDown aria-hidden className={cn("transition-smooth size-4 opacity-60", open && "rotate-180")} />
      </button>
      <Popover open={open} onClose={close} anchorRef={anchor} label={`موجودی ${title}`} width={PANEL_WIDTH}>
        <form onSubmit={(event) => { event.preventDefault(); void save(); }} className="flex flex-col gap-2 p-4">
          <ul className="divide-y divide-border">
            {units.map((unit) => <UnitEditor key={keyOf(unit)} unit={unit} draft={draftOf(unit)} onChange={(draft) => setDrafts((current) => ({ ...current, [keyOf(unit)]: draft }))} />)}
          </ul>
          <p role="status" className="flex items-center justify-between rounded-xl bg-surface-sunken px-3 py-2 text-sm">
            <span className="text-fg-muted">مجموع موجودی</span>
            <b>{nextTotal === total ? formatNumber(total) : `${formatNumber(total)} ← ${formatNumber(nextTotal)}`}</b>
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="submit" disabled={!valid || changes.length === 0 || saving} className="px-3">{saving && <Loader2 aria-hidden className="size-4 animate-spin" />}ذخیره</Button>
            <Button variant="soft" onClick={close} className="px-3">انصراف</Button>
          </div>
        </form>
      </Popover>
    </div>
  );
}
