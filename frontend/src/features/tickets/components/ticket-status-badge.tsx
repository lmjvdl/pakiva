import { cn } from "@/lib/cn";
import type { TicketListItem } from "@/features/tickets/schemas";

const tones: Record<TicketListItem["status"], string> = {
  open: "bg-warning/20 text-fg",
  answered: "bg-success/20 text-fg",
  customer_reply: "bg-primary-soft text-primary-ink",
  closed: "bg-surface-sunken text-fg-muted",
};

export function TicketStatusBadge({ ticket }: { ticket: Pick<TicketListItem, "status" | "status_label"> }) {
  return <span className={cn("rounded-full px-3 py-1 text-xs font-medium", tones[ticket.status])}>{ticket.status_label}</span>;
}
