"use client";

import { Dropdown } from "./dropdown";
import type { SelectBaseProps } from "./types";

interface SelectProps extends SelectBaseProps {
  value: string;
  onChange: (value: string) => void;
  /** Show a clear button once a value is picked. */
  clearable?: boolean;
  /** Name of the current value when it is not among `options` (e.g. a remote list that is loaded in pages). */
  selectedLabel?: string;
}

/** Single-select dropdown: searchable, keyboard accessible, bottom sheet on mobile. */
export function Select({ value, onChange, clearable, selectedLabel, ...base }: SelectProps) {
  const current = base.options.find((option) => option.value === value);
  return (
    <Dropdown
      {...base}
      multiple={false}
      selected={value ? [value] : []}
      onToggle={onChange}
      onClear={clearable ? () => onChange("") : undefined}
      display={current ? <>{current.icon}<span className="truncate">{current.label}</span></> : <span className="truncate">{selectedLabel ?? value}</span>}
    />
  );
}
