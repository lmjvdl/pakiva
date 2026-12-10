import { Check } from "lucide-react";

import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import type { ReturnRequest } from "@/features/returns/schemas";

/** History of a return request, newest step highlighted; failed ends (rejected/cancelled) use the danger tone. */
export function ReturnTimeline({ timeline }: { timeline: ReturnRequest["timeline"] }) {
  return (
    <ol className="flex flex-col rounded-card border border-border bg-surface-raised p-4">
      {timeline.map((event, index) => {
        const last = index === timeline.length - 1;
        const bad = event.status === "rejected" || event.status === "cancelled";
        return (
          <li key={`${event.status}-${event.created_at}`} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2", bad ? "border-danger bg-danger text-surface" : "border-primary bg-primary text-primary-fg")}>
                <Check className="size-3.5" aria-hidden />
              </span>
              {!last && <span className="w-0.5 flex-1 bg-primary" />}
            </div>
            <div className="pb-4 text-sm">
              <p className={cn(last && "font-medium", bad && "text-danger")}>{event.label}</p>
              <p className="text-xs text-fg-muted">{formatDateTime(event.created_at)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
