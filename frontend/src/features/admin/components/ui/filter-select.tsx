import { Select } from "@/components/ui/select";
import { RemoteSelect } from "@/features/admin/components/forms/remote-select";
import type { OptionsSource } from "@/features/admin/lib/fields";

interface FilterSelectProps {
  label: string;
  value: string;
  options?: { value: string; label: string }[];
  /** Admin endpoint the options come from, instead of `options`. */
  source?: OptionsSource;
  onChange: (value: string) => void;
}

/** Compact labelled select used above lists; empty value means "all". */
export function FilterSelect({ label, value, options = [], source, onChange }: FilterSelectProps) {
  const shared = { label, value, onChange, size: "sm", clearable: true, placeholder: "همه", className: "min-w-36" } as const;
  return (
    <div className="flex items-center gap-2 text-xs text-fg-muted">
      <span>{label}</span>
      {source ? <RemoteSelect {...shared} source={source} /> : <Select {...shared} options={options} />}
    </div>
  );
}
