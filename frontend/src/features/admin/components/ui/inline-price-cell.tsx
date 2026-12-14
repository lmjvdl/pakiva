"use client";

import { Check, Loader2, Pencil, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { z } from "zod";

import { PriceInput } from "@/components/ui/price-input";
import { cn } from "@/lib/cn";
import { formatToman } from "@/lib/format";

export interface PriceHint {
  text: string;
  tone: "neutral" | "success" | "danger";
  /** Extra lines under the hint, e.g. what each color ends up at. */
  notes?: string[];
}

interface InlinePriceCellProps {
  /** Current amount in Toman. */
  value: number;
  /** Accessible name of the editor, e.g. "قیمت فروش دیگ پخت". */
  label: string;
  /** Persist the new amount; resolves to whether it was saved (the backend explains failures). */
  onSave: (amount: number) => Promise<boolean>;
  /** Live feedback under the input while typing, computed from the draft amount. */
  hint?: (draft: number) => PriceHint;
  /** Muted line under the amount while not editing. */
  secondary?: ReactNode;
}

const draftSchema = z.string().regex(/^\d+$/).transform(Number);

const hintTone: Record<PriceHint["tone"], string> = { neutral: "text-fg-muted", success: "text-success", danger: "text-danger" };

/** A price shown as text that turns into a focused input on click: Enter saves, Esc cancels. */
export function InlinePriceCell({ value, label, onSave, hint, secondary }: InlinePriceCellProps) {
  const [shown, setShown] = useState(value);
  const [seen, setSeen] = useState(value);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const editor = useRef<HTMLDivElement>(null);
  const field = () => editor.current?.querySelector("input");

  if (value !== seen) {
    setSeen(value);
    setShown(value);
  }

  useEffect(() => {
    const input = editing ? editor.current?.querySelector("input") : null;
    input?.focus();
    input?.select();
  }, [editing]);

  const parsed = draftSchema.safeParse(draft);
  const amount = parsed.success ? parsed.data : null;
  const unchanged = amount === shown;

  const open = () => {
    setDraft(String(shown));
    setEditing(true);
  };
  const cancel = () => setEditing(false);
  const commit = async () => {
    if (amount === null || saving) return;
    if (unchanged) return cancel();
    setSaving(true);
    const saved = await onSave(amount);
    setSaving(false);
    if (!saved) return field()?.focus();
    setShown(amount);
    setEditing(false);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void commit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancel();
    }
  };

  if (!editing) {
    return (
      <div onClick={(event) => event.stopPropagation()} className="min-w-0">
        <button
          type="button"
          onClick={open}
          aria-label={`ویرایش ${label}`}
          className="transition-smooth group/price -mx-2 flex items-center gap-1.5 rounded-lg px-2 py-1 text-start hover:bg-primary-soft focus-visible:bg-primary-soft focus-visible:outline-none"
        >
          <span>{formatToman(shown)}</span>
          <Pencil aria-hidden className="size-3.5 shrink-0 text-fg-muted opacity-70 transition-opacity pointer-fine:opacity-0 group-hover/price:opacity-100 group-focus-visible/price:opacity-100" />
        </button>
        {secondary && <div className="text-xs text-fg-muted">{secondary}</div>}
      </div>
    );
  }

  const feedback = amount === null ? { text: "مبلغ را به عدد وارد کنید.", tone: "danger" as const } : hint?.(amount);
  return (
    <div ref={editor} onClick={(event) => event.stopPropagation()} onKeyDown={onKeyDown} className="flex min-w-0 flex-col gap-1.5">
      <PriceInput
        aria-label={label}
        value={draft}
        onValueChange={setDraft}
        disabled={saving}
        className="h-9 w-full rounded-lg border border-primary bg-surface px-2 text-sm outline-none disabled:opacity-60"
      />
      <div className="grid grid-cols-2 gap-1">
        <button type="button" aria-label="ذخیره" disabled={amount === null || saving} onClick={() => void commit()} className="transition-smooth grid h-8 place-items-center rounded-lg bg-primary text-primary-fg hover:bg-primary-strong disabled:opacity-40">
          {saving ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Check aria-hidden className="size-4" />}
        </button>
        <button type="button" aria-label="انصراف" disabled={saving} onClick={cancel} className="transition-smooth grid h-8 place-items-center rounded-lg bg-surface-sunken text-fg-muted hover:text-fg">
          <X aria-hidden className="size-4" />
        </button>
      </div>
      {feedback && (
        <div role="status" className={cn("flex flex-col gap-0.5 text-xs", hintTone[feedback.tone])}>
          <p>{feedback.text}</p>
          {feedback.notes?.map((note) => <p key={note} className="text-fg-muted">{note}</p>)}
        </div>
      )}
    </div>
  );
}
