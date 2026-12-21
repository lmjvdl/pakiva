import { cn } from "@/lib/cn";
import type { ReturnStatus } from "@/features/returns/schemas";

const tones: Record<ReturnStatus, string> = {
  requested: "bg-warning/20 text-fg",
  approved: "bg-primary-soft text-primary-ink",
  received: "bg-primary-soft text-primary-ink",
  refunded: "bg-success/20 text-fg",
  rejected: "bg-danger/15 text-danger",
  cancelled: "bg-surface-sunken text-fg-muted",
};

export function ReturnStatusBadge({ status, label }: { status: ReturnStatus; label: string }) {
  return <span className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-medium", tones[status])}>{label}</span>;
}
