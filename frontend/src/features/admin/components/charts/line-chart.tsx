"use client";

import { useState } from "react";

import { cn } from "@/lib/cn";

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
  height?: number;
}

const W = 640;
const PAD = { top: 12, right: 8, bottom: 22, left: 8 };
const tones = {
  primary: { stroke: "stroke-primary", fill: "fill-primary", area: "fill-primary/10" },
  accent: { stroke: "stroke-accent", fill: "fill-accent", area: "fill-accent/10" },
} as const;

/** Lightweight SVG line/area chart; colors come from theme tokens. */
export function LineChart({ points, series, format, height = 220 }: LineChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...points.flatMap((p) => p.values));
  const innerW = W - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length <= 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const path = (index: number) => points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.values[index] ?? 0).toFixed(1)}`).join(" ");
  const active = hover !== null ? points[hover] : undefined;
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));

  return (
    <div className="relative" dir="ltr">
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" onPointerLeave={() => setHover(null)}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const ratio = (event.clientX - rect.left) / rect.width;
          setHover(Math.min(points.length - 1, Math.max(0, Math.round(((ratio * W - PAD.left) / innerW) * (points.length - 1)))));
        }}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <line key={t} x1={PAD.left} x2={W - PAD.right} y1={PAD.top + innerH * t} y2={PAD.top + innerH * t} className="stroke-border" strokeWidth={1} />
        ))}
        {series.map((s, index) => (
          <g key={s.name}>
            {index === 0 && points.length > 1 && (
              <path d={`${path(index)} L${x(points.length - 1)},${PAD.top + innerH} L${x(0)},${PAD.top + innerH} Z`} className={tones[s.tone].area} />
            )}
            <path d={path(index)} fill="none" className={tones[s.tone].stroke} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {hover !== null && <circle cx={x(hover)} cy={y(points[hover]?.values[index] ?? 0)} r={4} className={tones[s.tone].fill} />}
          </g>
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} className="stroke-fg-muted" strokeDasharray="3 3" />}
        {points.map((p, i) => i % labelEvery === 0 && (
          <text key={p.label + i} x={x(i)} y={height - 6} textAnchor="middle" className="fill-fg-muted text-[10px]">{p.label}</text>
        ))}
      </svg>
      {active && (
        <div className="pointer-events-none absolute start-2 top-2 rounded-xl border border-border bg-glass px-3 py-2 text-xs shadow-card backdrop-blur-md" dir="rtl">
          <p className="mb-1 font-bold">{active.label}</p>
          {series.map((s, i) => (
            <p key={s.name} className="flex items-center gap-2">
              <span className={cn("size-2 rounded-full", s.tone === "primary" ? "bg-primary" : "bg-accent")} />
              {s.name}: {format(active.values[i] ?? 0)}
            </p>
          ))}
        </div>
      )}
      <div className="mt-2 flex gap-4 text-xs text-fg-muted" dir="rtl">
        {series.map((s) => (
          <span key={s.name} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", s.tone === "primary" ? "bg-primary" : "bg-accent")} />{s.name}</span>
        ))}
      </div>
    </div>
  );
}
