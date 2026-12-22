"use client";

import { Search } from "lucide-react";
import { useState } from "react";

interface ListSearchProps {
  value: string;
  onChange: (value: string) => void;
}

/** Search box above admin lists. Shows the typed text at once and follows `value` again when the URL has caught up. */
export function ListSearch({ value, onChange }: ListSearchProps) {
  const [draft, setDraft] = useState<string | null>(null);
  if (draft !== null && draft === value) setDraft(null);
  return (
    <div className="relative min-w-52 flex-1 sm:max-w-sm">
      <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
      <input
        value={draft ?? value}
        onChange={(event) => {
          setDraft(event.target.value);
          onChange(event.target.value);
        }}
        placeholder="جستجو..."
        aria-label="جستجو"
        className="h-10 w-full rounded-xl border border-border bg-surface-raised ps-9 pe-3 text-sm outline-none transition-smooth focus:border-primary"
      />
    </div>
  );
}
