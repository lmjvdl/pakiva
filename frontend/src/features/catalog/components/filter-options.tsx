"use client";

import { Search } from "lucide-react";
import { useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";

export interface FilterOption {
  value: string;
  label: string;
  count: number;
  /** Shown before the label, e.g. a color swatch. */
  mark?: ReactNode;
}

interface FilterOptionsProps {
  title: string;
  options: FilterOption[];
  selected: string[];
  onToggle: (value: string) => void;
}

const SEARCH_FROM = 9;

/** Check list of one filter; long lists scroll in place and get their own search. Values no product has left are dimmed. */
export function FilterOptions({ title, options, selected, onToggle }: FilterOptionsProps) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const visible = options.filter((option) => option.label.toLowerCase().includes(needle));
  return (
    <div className="flex flex-col gap-1">
      {options.length >= SEARCH_FROM && (
        <label className="relative mb-1 block">
          <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={strings.searchIn(title)} placeholder={strings.searchIn(title)} className="transition-smooth h-10 w-full rounded-xl border border-border bg-surface ps-9 pe-3 text-sm outline-none focus:border-primary" />
        </label>
      )}
      <ul className="max-h-60 overflow-y-auto overscroll-contain">
        {visible.map((option) => {
          const checked = selected.includes(option.value);
          const unavailable = option.count === 0 && !checked;
          return (
            <li key={option.value}>
              <label className={cn("flex min-h-10 items-center gap-2.5 text-sm", unavailable ? "opacity-45" : "cursor-pointer")}>
                <input type="checkbox" checked={checked} disabled={unavailable} onChange={() => onToggle(option.value)} className="size-4 shrink-0 accent-primary" />
                {option.mark}
                <span className="min-w-0 flex-1 break-words">{option.label}</span>
                <span className="text-xs text-fg-muted">{formatNumber(option.count)}</span>
              </label>
            </li>
          );
        })}
        {visible.length === 0 && <li className="py-3 text-center text-xs text-fg-muted">{strings.noFilterMatch}</li>}
      </ul>
    </div>
  );
}
