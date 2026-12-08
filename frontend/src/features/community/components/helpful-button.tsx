"use client";

import { ThumbsUp } from "lucide-react";

import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";

interface HelpfulButtonProps {
  count: number;
  voted: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

/** "This was helpful" toggle with its counter. */
export function HelpfulButton({ count, voted, disabled, onToggle }: HelpfulButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={voted}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "transition-smooth inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs disabled:opacity-60",
        voted ? "border-primary bg-primary-soft text-primary-ink" : "border-border text-fg-muted hover:text-fg",
      )}
    >
      <ThumbsUp className={cn("size-4", voted && "fill-current")} aria-hidden />
      {strings.helpful}
      <span className="font-bold">{formatNumber(count)}</span>
    </button>
  );
}
