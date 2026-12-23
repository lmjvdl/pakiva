"use client";

import { useState } from "react";

import { cn } from "@/lib/cn";

interface ToggleCellProps {
  value: boolean;
  /** Accessible name, e.g. "فعال بودن قاب آیفون". */
  label: string;
  onText: string;
  offText: string;
  /** Persist the new state; resolves to whether it was saved. */
  onSave: (next: boolean) => Promise<boolean>;
}

/** On/off switch of a list row: flips at once and falls back when the server refuses. */
export function ToggleCell({ value, label, onText, offText, onSave }: ToggleCellProps) {
  const [pending, setPending] = useState<boolean | null>(null);
  const shown = pending ?? value;
  const flip = async () => {
    setPending(!value);
    await onSave(!value);
    setPending(null);
  };
  return (
    <div onClick={(event) => event.stopPropagation()}>
      <button
        type="button" role="switch" aria-checked={shown} aria-label={label} disabled={pending !== null} onClick={() => void flip()}
        className="-m-1 flex min-h-11 items-center gap-2 rounded-lg p-1 text-xs font-medium disabled:cursor-wait"
      >
        <span aria-hidden dir="ltr" className={cn("transition-smooth flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5", shown ? "border-success bg-success" : "border-border bg-surface-sunken")}>
          <span className={cn("transition-smooth size-4.5 rounded-full bg-surface shadow-sm", shown ? "translate-x-4" : "bg-fg-muted")} />
        </span>
        <span className={shown ? undefined : "text-fg-muted"}>{shown ? onText : offText}</span>
      </button>
    </div>
  );
}
