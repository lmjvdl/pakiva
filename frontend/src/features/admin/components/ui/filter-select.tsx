import { Select } from "@/components/ui/select";

interface FilterSelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

/** Compact labelled select used above lists; empty value means "all". */
export function FilterSelect({ label, value, options, onChange }: FilterSelectProps) {
  return (
    <div className="flex items-center gap-2 text-xs text-fg-muted">
      <span>{label}</span>
      <Select label={label} size="sm" clearable value={value} onChange={onChange} options={options} placeholder="همه" className="min-w-36" />
    </div>
  );
}
