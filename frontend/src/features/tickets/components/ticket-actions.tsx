"use client";

import { Star } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { notify, requestJson } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";
import { ticketDetailSchema, type TicketDetail } from "@/features/tickets/schemas";

/** Close / reopen / rate controls. */
export function TicketActions({ ticket }: { ticket: TicketDetail }) {
  const router = useRouter();
  const run = async (action: "close" | "reopen" | "rate", body?: unknown) => {
    const result = await requestJson({ method: "POST", path: `/support/tickets/${ticket.number}/${action}/`, body, schema: ticketDetailSchema });
    notify(result);
    if (result.ok) router.refresh();
  };
  if (ticket.status !== "closed") {
    return <Button variant="soft" onClick={() => run("close")}>{strings.closeTicket}</Button>;
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-fg-muted">{strings.ticketClosedHint}</p>
      <Button variant="soft" onClick={() => run("reopen")} className="self-start">{strings.reopenTicket}</Button>
      {ticket.rating === null && (
        <div className="flex items-center gap-1" role="group" aria-label={strings.rateTicket}>
          <span className="me-2 text-sm">{strings.rateTicket}</span>
          {[1, 2, 3, 4, 5].map((value) => (
            <button key={value} type="button" aria-label={String(value)} onClick={() => run("rate", { rating: value })} className="transition-smooth hover:scale-110">
              <Star className={cn("size-6 text-accent")} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
