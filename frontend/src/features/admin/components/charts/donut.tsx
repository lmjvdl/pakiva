import { formatNumber } from "@/lib/format";

interface DonutProps {
  slices: { label: string; value: number }[];
}

const toneClasses = ["stroke-primary", "stroke-accent", "stroke-success", "stroke-warning", "stroke-danger", "stroke-fg-muted"];
const dotClasses = ["bg-primary", "bg-accent", "bg-success", "bg-warning", "bg-danger", "bg-fg-muted"];

/** Donut with legend; segments cycle through theme tones. */
export function Donut({ slices }: DonutProps) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 100 100" className="size-32 shrink-0 -rotate-90" role="img">
        <circle cx="50" cy="50" r={radius} fill="none" className="stroke-surface-sunken" strokeWidth="14" />
        {total > 0 && slices.map((slice, index) => {
          const length = (slice.value / total) * circumference;
          const circle = (
            <circle key={slice.label} cx="50" cy="50" r={radius} fill="none" strokeWidth="14"
              className={toneClasses[index % toneClasses.length]}
              strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-offset} />
          );
          offset += length;
          return circle;
        })}
      </svg>
      <ul className="flex flex-col gap-1.5 text-sm">
        {slices.map((slice, index) => (
          <li key={slice.label} className="flex items-center gap-2">
            <span className={`size-2.5 rounded-full ${dotClasses[index % dotClasses.length]}`} />
            <span>{slice.label}</span>
            <span className="text-xs text-fg-muted">{formatNumber(slice.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
