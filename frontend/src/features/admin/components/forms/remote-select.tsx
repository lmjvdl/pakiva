"use client";

import { useState } from "react";

import { Select, type SelectBaseProps } from "@/components/ui/select";
import type { OptionsSource } from "@/features/admin/lib/fields";
import { useOptionLabels, useOptionPage } from "@/features/admin/lib/use-options";
import { useDebounced } from "@/lib/hooks/use-debounced";

interface RemoteSelectProps extends Omit<SelectBaseProps, "options" | "onSearchChange"> {
  source: OptionsSource;
  value: string;
  onChange: (value: string) => void;
  clearable?: boolean;
}

/**
 * Select fed by an admin endpoint. Long lists arrive one page at a time, so typing searches on the server and the name
 * of a saved value outside the loaded page is fetched on its own; an id is never shown in its place.
 */
export function RemoteSelect({ source, value, onChange, ...base }: RemoteSelectProps) {
  const [query, setQuery] = useState("");
  const [partial, setPartial] = useState(false);
  const search = useDebounced(query.trim());
  const { options, complete } = useOptionPage(source, partial ? search : "");
  if (!search && !complete && !partial) setPartial(true);
  const labels = useOptionLabels(source, value && options.length > 0 ? [value] : [], options);
  return <Select {...base} value={value} onChange={onChange} options={options} selectedLabel={labels[value] ?? "…"} onSearchChange={partial ? setQuery : undefined} />;
}
