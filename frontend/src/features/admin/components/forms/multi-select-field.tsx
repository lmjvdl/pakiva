"use client";

import { Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import type { OptionsSource } from "@/features/admin/lib/fields";
import { useOptionLabels, useOptions, type Option } from "@/features/admin/lib/use-options";

interface MultiSelectFieldProps {
  id: string;
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  source?: OptionsSource;
  staticOptions?: Option[];
}

const DEBOUNCE_MS = 300;

function useDebounced(value: string): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return debounced;
}

/** Searchable multi-select: selected items are removable chips, candidates live in a compact scrollable list. */
export function MultiSelectField({ id, label, value, onChange, source, staticOptions }: MultiSelectFieldProps) {
  const [query, setQuery] = useState("");
  const debounced = useDebounced(query.trim());
  const remote = Boolean(source) && !source?.tree;
  const loaded = useOptions(source, remote ? debounced : "");
  const candidates = useMemo(() => {
    const all = staticOptions ?? loaded;
    if (remote || !query.trim()) return all;
    return all.filter((option) => option.label.includes(query.trim()));
  }, [staticOptions, loaded, remote, query]);
  const labels = useOptionLabels(source, value, staticOptions ?? loaded);

  const toggle = (optionValue: string) =>
    onChange(value.includes(optionValue) ? value.filter((v) => v !== optionValue) : [...value, optionValue]);

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border p-2.5">
      {value.length > 0 && (
        <ul className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto" aria-label={label}>
          {value.map((selected) => (
            <li key={selected} className="flex max-w-full items-center gap-1 rounded-full bg-primary-soft py-1 ps-3 pe-1 text-xs text-primary-ink">
              <span className="truncate">{labels[selected] ?? "…"}</span>
              <button type="button" onClick={() => toggle(selected)} aria-label="حذف" className="transition-smooth grid size-6 shrink-0 place-items-center rounded-full hover:bg-surface">
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
        <input
          id={id}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="جستجو..."
          className="w-full rounded-xl border border-border bg-surface py-2 ps-9 pe-3 text-sm outline-none transition-smooth focus:border-primary"
        />
      </div>
      <ul className="flex max-h-48 flex-col overflow-y-auto" role="listbox" aria-multiselectable="true">
        {candidates.length === 0 && <li className="px-2 py-3 text-center text-xs text-fg-muted">موردی یافت نشد</li>}
        {candidates.map((option) => {
          const checked = value.includes(option.value);
          return (
            <li key={option.value} role="option" aria-selected={checked}>
              <label className={cn("flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm hover:bg-surface-sunken", checked && "text-primary-ink")}>
                <input type="checkbox" className="size-4 shrink-0 accent-primary" checked={checked} onChange={() => toggle(option.value)} />
                <span className="truncate">{option.label}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-fg-muted">{formatNumber(value.length)} مورد انتخاب شده</p>
    </div>
  );
}
