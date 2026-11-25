import { cn } from "@/lib/cn";

/** Pulsing placeholder block. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-xl bg-surface-sunken", className)} />;
}
