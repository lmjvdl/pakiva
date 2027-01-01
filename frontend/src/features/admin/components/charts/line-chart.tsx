"use client";

import { useState, type PointerEvent } from "react";

import { cn } from "@/lib/cn";
import { formatCompact } from "@/lib/format";
import { useElementWidth } from "@/lib/use-element-width";

export interface ChartPoint {
  label: string;
  values: number[];
}

export interface ChartSeries {
  name: string;
  tone: "primary" | "accent";
}

interface LineChartProps {
  points: ChartPoint[];
  series: ChartSeries[];
  format: (value: number) => string;
}

/** Drawn at this width until the real one is measured. */
const FALLBACK_WIDTH = 640;
const NARROW = 480;
const PAD = { top: 20, right: 12, bottom: 26, left: 12 };
/** Room one date label needs, so neighbours never touch. */
const LABEL_WIDTH = 84;
const GRID_LINES = 4;
/** Keeps number and unit in Persian order inside the left-to-right drawing. */
const isolate = (text: string): string => `\u2067${text}\u2069`;
const tones = {
  primary: { stroke: "stroke-primary", fill: "fill-primary", area: "fill-primary/10", dot: "bg-primary" },
  accent: { stroke: "stroke-accent", fill: "fill-accent", area: "fill-accent/10", dot: "bg-accent" },
} as const;

/** Line/area chart drawn at the pixel size of its container, so text and lines stay the same size on a phone and on a wide screen. */
export function LineChart({ points, series, format }: LineChartProps) {
  const [ref, measured] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const width = measured || FALLBACK_WIDTH;
  const height = width < NARROW ? 220 : 280;
  const values = points.flatMap((point) => point.values);
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const innerW = Math.max(1, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  const last = points.length - 1;
  const x = (index: number) => PAD.left + (last <= 0 ? innerW / 2 : (index / last) * innerW);
  const y = (value: number) => PAD.top + ((max - value) / (max - min)) * innerH;
  const line = (index: number) => points.map((point, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(point.values[index] ?? 0).toFixed(1)}`).join(" ");
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(innerW / LABEL_WIDTH))));
  const anchor = (index: number) => (last <= 0 ? "middle" : index === 0 ? "start" : x(index) + LABEL_WIDTH / 2 > width ? "end" : "middle");
  const grid = Array.from({ length: GRID_LINES + 1 }, (_, index) => (max * index) / GRID_LINES);
  const active = hover === null ? undefined : points[hover];

  const track = (event: PointerEvent<SVGSVGElement>) => {
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left - PAD.left;
    setHover(Math.min(last, Math.max(0, Math.round((offset / innerW) * last))));
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-muted">
        {series.map((item) => <span key={item.name} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", tones[item.tone].dot)} />{item.name}</span>)}
      </div>
      <div ref={ref} className="relative min-w-0 overflow-hidden" dir="ltr">
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block touch-pan-y" role="img" aria-label={series.map((item) => item.name).join(" و ")} onPointerMove={track} onPointerDown={track} onPointerLeave={() => setHover(null)}>
          {grid.map((value) => (
            <line key={value} x1={PAD.left} x2={width - PAD.right} y1={y(value)} y2={y(value)} className="stroke-border" />
          ))}
          {series.map((item, index) => (
            <g key={item.name}>
              {index === 0 && points.length > 1 && <path d={`${line(index)} L${x(last)},${y(0)} L${x(0)},${y(0)} Z`} className={tones[item.tone].area} />}
              <path d={line(index)} fill="none" className={tones[item.tone].stroke} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {(active || points.length === 1) && <circle cx={x(hover ?? 0)} cy={y(points[hover ?? 0]?.values[index] ?? 0)} r={4} className={tones[item.tone].fill} />}
            </g>
          ))}
          {grid.map((value) => <text key={value} x={PAD.left} y={y(value) - 5} className="fill-fg-muted stroke-surface-raised stroke-[3px] text-[11px] [paint-order:stroke]">{isolate(formatCompact(Math.round(value)))}</text>)}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} className="stroke-fg-muted" strokeDasharray="3 3" />}
          {points.map((point, index) => index % labelEvery === 0 && (
            <text key={`${point.label}${index}`} x={x(index)} y={height - 7} textAnchor={anchor(index)} className="fill-fg-muted text-[11px]">{point.label}</text>
          ))}
        </svg>
        {active && hover !== null && (
          <div role="status" dir="rtl" className={cn("pointer-events-none absolute top-2 rounded-xl border border-border bg-glass px-3 py-2 text-xs shadow-card backdrop-blur-md", x(hover) > width / 2 ? "left-2" : "right-2")}>
            <p className="mb-1 font-bold">{active.label}</p>
            {series.map((item, index) => (
              <p key={item.name} className="flex items-center gap-2"><span className={cn("size-2 rounded-full", tones[item.tone].dot)} />{item.name}: {format(active.values[index] ?? 0)}</p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
