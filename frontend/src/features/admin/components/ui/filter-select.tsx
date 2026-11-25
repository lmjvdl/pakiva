interface FilterSelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

/** Compact labelled select used above lists. */
export function FilterSelect({ label, value, options, onChange }: FilterSelectProps) {
  return (
    <label className="flex items-center gap-2 text-xs text-fg-muted">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 rounded-xl border border-border bg-surface-raised px-2 text-sm text-fg outline-none focus:border-primary">
        <option value="">همه</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}
