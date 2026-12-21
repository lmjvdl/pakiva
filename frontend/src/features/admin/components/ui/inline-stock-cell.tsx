"use client";

import { Check, Loader2, Minus, Pencil, Plus, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { NumericInput } from "@/components/ui/numeric-input";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { ToneBadge, type Tone } from "@/features/admin/components/ui/tone-badge";

interface InlineStockCellProps {
  value: number;
  /** Accessible name, e.g. "موجودی دیگ پخت". */
  label: string;
  /** Persist the new count; resolves to whether it was saved (the backend explains failures). */
  onSave: (count: number) => Promise<boolean>;
  /** Stock that is only a sum (products with colors): shown, not editable here. */
  lockedReason?: string;
  /** At or below this count the badge warns. */
  lowAt?: number;
}

const SHIFT_STEP = 10;

const toneOf = (count: number, lowAt: number): Tone => (count === 0 ? "danger" : count <= lowAt ? "warning" : "neutral");

/**
 * A stock count shown as a badge that edits in place: click it, or focus it and press ArrowUp/ArrowDown (Shift = ±10).
 * While editing, the same keys step the number, Enter saves and Esc cancels.
 */
export function InlineStockCell({ value, label, onSave, lockedReason, lowAt = 5 }: InlineStockCellProps) {
  const [shown, setShown] = useState(value);
  const [seen, setSeen] = useState(value);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const editor = useRef<HTMLDivElement>(null);

  if (value !== seen) {
    setSeen(value);
    setShown(value);
  }

  useEffect(() => {
    if (!editing) return;
    const input = editor.current?.querySelector("input");
    input?.focus();
    input?.select();
  }, [editing]);

  const parsed = /^\d{1,9}$/.test(draft) ? Number(draft) : null;
  const change = parsed === null ? 0 : parsed - shown;

  const begin = (next: number) => {
    setDraft(String(Math.max(0, next)));
    setEditing(true);
  };
  const stepDraft = (direction: 1 | -1, big: boolean) => setDraft(String(Math.max(0, (parsed ?? shown) + direction * (big ? SHIFT_STEP : 1))));
  const cancel = () => setEditing(false);
  const commit = async () => {
    if (parsed === null || saving) return;
    if (parsed === shown) return cancel();
    setSaving(true);
    const saved = await onSave(parsed);
    setSaving(false);
    if (!saved) return editor.current?.querySelector("input")?.focus();
    setShown(parsed);
    setEditing(false);
  };

  if (lockedReason) {
    return <span title={lockedReason}><ToneBadge tone={toneOf(shown, lowAt)}>{formatNumber(shown)}</ToneBadge></span>;
  }

  if (!editing) {
    const onKey = (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      begin(shown + (event.key === "ArrowUp" ? 1 : -1) * (event.shiftKey ? SHIFT_STEP : 1));
    };
    return (
      <div onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          onClick={() => begin(shown)}
          onKeyDown={onKey}
          aria-label={`ویرایش ${label}`}
          className="transition-smooth group/stock -mx-1 inline-flex items-center gap-1.5 rounded-full px-1 py-0.5 hover:bg-primary-soft focus-visible:bg-primary-soft focus-visible:outline-none"
        >
          <ToneBadge tone={toneOf(shown, lowAt)}>{formatNumber(shown)}</ToneBadge>
          <Pencil aria-hidden className="size-3.5 shrink-0 text-fg-muted opacity-70 transition-opacity pointer-fine:opacity-0 group-hover/stock:opacity-100 group-focus-visible/stock:opacity-100" />
        </button>
      </div>
    );
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void commit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancel();
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      stepDraft(event.key === "ArrowUp" ? 1 : -1, event.shiftKey);
    }
  };
  const stepButton = "grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-surface hover:bg-surface-sunken disabled:opacity-40";
  return (
    <div ref={editor} onClick={(event) => event.stopPropagation()} onKeyDown={onKeyDown} className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center gap-1">
        <button type="button" aria-label="کاهش" disabled={saving || (parsed ?? shown) <= 0} onClick={() => stepDraft(-1, false)} className={stepButton}><Minus aria-hidden className="size-4" /></button>
        <NumericInput aria-label={label} stepper={false} value={draft} onValueChange={setDraft} disabled={saving} className="h-9 w-16 min-w-0 rounded-lg border border-primary bg-surface px-1 text-center text-sm outline-none disabled:opacity-60" />
        <button type="button" aria-label="افزایش" disabled={saving} onClick={() => stepDraft(1, false)} className={stepButton}><Plus aria-hidden className="size-4" /></button>
      </div>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="ذخیره" disabled={parsed === null || saving} onClick={() => void commit()} className="transition-smooth grid h-8 flex-1 place-items-center rounded-lg bg-primary text-primary-fg hover:bg-primary-strong disabled:opacity-40">
          {saving ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Check aria-hidden className="size-4" />}
        </button>
        <button type="button" aria-label="انصراف" disabled={saving} onClick={cancel} className="transition-smooth grid h-8 flex-1 place-items-center rounded-lg bg-surface-sunken text-fg-muted hover:text-fg"><X aria-hidden className="size-4" /></button>
      </div>
      <p role="status" className={cn("text-xs", parsed === null ? "text-danger" : change === 0 ? "text-fg-muted" : change > 0 ? "text-success" : "text-danger")}>
        {parsed === null ? "تعداد را به عدد وارد کنید." : change === 0 ? "بدون تغییر" : `${change > 0 ? "افزایش" : "کاهش"} ${formatNumber(Math.abs(change))} عدد`}
      </p>
    </div>
  );
}
