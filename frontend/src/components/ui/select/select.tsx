"use client";

import { Dropdown } from "./dropdown";
import type { SelectBaseProps } from "./types";

interface SelectProps extends SelectBaseProps {
  value: string;
  onChange: (value: string) => void;
  /** Show a clear button once a value is picked. */
  clearable?: boolean;
}

/** Single-select dropdown: searchable, keyboard accessible, bottom sheet on mobile. */
export function Select({ value, onChange, clearable, ...base }: SelectProps) {
  const current = base.options.find((option) => option.value === value);
  return (
    <Dropdown
      {...base}
      multiple={false}
      selected={value ? [value] : []}
      onToggle={onChange}
      onClear={clearable ? () => onChange("") : undefined}
      display={current ? <>{current.icon}<span className="truncate">{current.label}</span></> : <span className="truncate">{value}</span>}
    />
  );
}
