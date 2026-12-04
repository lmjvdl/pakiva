import { cn } from "@/lib/cn";

const tones = {
  neutral: "bg-surface-sunken text-fg-muted",
  success: "bg-success/20 text-fg",
  warning: "bg-warning/20 text-fg",
  danger: "bg-danger/15 text-danger",
  primary: "bg-primary-soft text-primary-ink",
} as const;

export type Tone = keyof typeof tones;

export function ToneBadge({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium", tones[tone])}>{children}</span>;
}
