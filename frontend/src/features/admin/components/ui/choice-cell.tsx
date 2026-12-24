"use client";

import { useState } from "react";

import { Select, type SelectOption } from "@/components/ui/select";

interface ChoiceCellProps {
  value: string;
  options: SelectOption[];
  /** Accessible name, e.g. "روش ارسال اتو بخار". */
  label: string;
  /** Name of the current value when it is not among the options. */
  selectedLabel?: string;
  /** Persist the new choice; resolves to whether it was saved. */
  onSave: (next: string) => Promise<boolean>;
}

/** Dropdown of a list row: shows the new choice at once and falls back when the server refuses. */
export function ChoiceCell({ value, options, label, selectedLabel, onSave }: ChoiceCellProps) {
  const [pending, setPending] = useState<string | null>(null);
  const pick = async (next: string) => {
    if (next === value || pending !== null) return;
    setPending(next);
    await onSave(next);
    setPending(null);
  };
  return (
    <div onClick={(event) => event.stopPropagation()}>
      <Select size="sm" label={label} value={pending ?? value} options={options} selectedLabel={selectedLabel} onChange={(next) => void pick(next)} />
    </div>
  );
}
