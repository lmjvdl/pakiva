"use client";

import { useEffect, useState } from "react";

import { MultiSelect } from "@/components/ui/select";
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

/** Admin multi-select bound to a remote (debounced search) or static options source. */
export function MultiSelectField({ id, label, value, onChange, source, staticOptions }: MultiSelectFieldProps) {
  const [query, setQuery] = useState("");
  const debounced = useDebounced(query.trim());
  const remote = Boolean(source) && !source?.tree;
  const loaded = useOptions(source, remote ? debounced : "");
  const options = staticOptions ?? loaded;
  const labels = useOptionLabels(source, value, options);
  return (
    <MultiSelect
      id={id}
      label={label}
      placeholder="انتخاب کنید"
      value={value}
      onChange={onChange}
      options={options}
      selectedLabels={labels}
      searchable
      onSearchChange={remote ? setQuery : undefined}
    />
  );
}
