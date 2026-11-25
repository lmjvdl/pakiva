import { formatNumber } from "@/lib/format";

interface BarListProps {
  items: { label: string; value: number }[];
  format?: (value: number) => string;
}

/** Horizontal ranked bars. */
export function BarList({ items, format = formatNumber }: BarListProps) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((item) => (
        <li key={item.label} className="text-sm">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="truncate">{item.label}</span>
            <span className="shrink-0 text-xs text-fg-muted">{format(item.value)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-sunken">
            <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
