"use client";

import { Plus, X } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

import { fieldClass } from "@/features/community/lib/field-class";
import { strings } from "@/lib/strings";
import { MAX_POINTS } from "@/features/reviews/schemas";

interface PointsInputProps {
  id: string;
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
}

/** Short bullet-list editor (pros or cons): type, press Enter to add, tap a chip's × to remove. */
export function PointsInput({ id, label, value, onChange }: PointsInputProps) {
  const [draft, setDraft] = useState("");
  const full = value.length >= MAX_POINTS;

  const add = () => {
    const text = draft.trim();
    if (!text || full || value.includes(text)) return;
    onChange([...value, text]);
    setDraft("");
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    add();
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs text-fg-muted">{label}</label>
      <div className="flex gap-2">
        <input id={id} value={draft} maxLength={80} disabled={full} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown} placeholder={strings.addPointPlaceholder} className={fieldClass} />
        <button type="button" onClick={add} disabled={full || !draft.trim()} aria-label={strings.addPoint} className="transition-smooth flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-ink hover:bg-surface-sunken disabled:opacity-50">
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
      {value.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {value.map((point) => (
            <li key={point} className="flex items-center gap-1 rounded-full bg-surface-sunken py-1 ps-3 pe-1 text-xs">
              {point}
              <button type="button" onClick={() => onChange(value.filter((p) => p !== point))} aria-label={`${strings.removePoint}: ${point}`} className="flex size-6 items-center justify-center rounded-full hover:bg-border">
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
