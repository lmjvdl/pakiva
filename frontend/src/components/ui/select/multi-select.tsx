"use client";

import { X } from "lucide-react";

import { formatNumber } from "@/lib/format";
import { Dropdown } from "./dropdown";
import type { SelectBaseProps } from "./types";

const MAX_CHIPS = 2;

interface MultiSelectProps extends SelectBaseProps {
  value: string[];
  onChange: (value: string[]) => void;
  /** Labels for selected values that are not in `options` (e.g. outside the current search page). */
  selectedLabels?: Record<string, string>;
}

/** Multi-select dropdown: selections show as removable chips in the trigger; the list stays open while picking. */
export function MultiSelect({ value, onChange, selectedLabels, ...base }: MultiSelectProps) {
  const labelOf = (item: string) => base.options.find((option) => option.value === item)?.label ?? selectedLabels?.[item] ?? "…";
  const remove = (item: string) => onChange(value.filter((v) => v !== item));
  const toggle = (item: string) => (value.includes(item) ? remove(item) : onChange([...value, item]));
  return (
    <Dropdown
      {...base}
      multiple
      selected={value}
      onToggle={toggle}
      onClear={() => onChange([])}
      onSelectAll={(all) => onChange([...new Set([...value, ...all])])}
      display={
        <>
          {value.slice(0, MAX_CHIPS).map((item) => (
            <span key={item} className="flex max-w-[10rem] items-center gap-1 rounded-full bg-primary-soft py-0.5 ps-2.5 pe-1 text-xs text-primary-ink">
              <span className="truncate">{labelOf(item)}</span>
              <span role="button" tabIndex={-1} aria-label={`حذف ${labelOf(item)}`} onClick={(event) => { event.stopPropagation(); remove(item); }} className="grid size-5 shrink-0 place-items-center rounded-full hover:bg-surface"><X className="size-3" /></span>
            </span>
          ))}
          {value.length > MAX_CHIPS && <span className="shrink-0 text-xs text-fg-muted">+{formatNumber(value.length - MAX_CHIPS)}</span>}
        </>
      }
    />
  );
}
