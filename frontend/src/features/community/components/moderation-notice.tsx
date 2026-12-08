import { Clock, XCircle } from "lucide-react";

import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";

interface ModerationNoticeProps {
  status: "pending" | "approved" | "rejected";
  statusLabel: string;
  reason?: string;
}

/** Tells the author their content is waiting for review or was not published (hidden once approved). */
export function ModerationNotice({ status, statusLabel, reason }: ModerationNoticeProps) {
  if (status === "approved") return null;
  const rejected = status === "rejected";
  const Icon = rejected ? XCircle : Clock;
  return (
    <p className={cn("flex flex-wrap items-center gap-1.5 rounded-xl px-3 py-2 text-xs", rejected ? "bg-danger/10 text-danger" : "bg-warning/20 text-fg")}>
      <Icon className="size-4 shrink-0" aria-hidden />
      <b>{statusLabel}</b>
      {rejected && reason && <span>{strings.rejectionReason} {reason}</span>}
    </p>
  );
}
