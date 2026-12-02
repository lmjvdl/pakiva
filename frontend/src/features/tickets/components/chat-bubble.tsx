import { Check, Headset, LoaderCircle } from "lucide-react";

import { cn } from "@/lib/cn";
import { formatTime } from "@/lib/format";
import { ChatAttachments } from "@/features/tickets/components/chat-attachments";
import type { TicketMessage } from "@/features/tickets/schemas";

interface ChatBubbleProps {
  message: TicketMessage;
  /** Sent by the customer (aligned to the start side, brand colored). */
  own: boolean;
  pending?: boolean;
}

/** One chat message: support on the left with an avatar, the customer on the right in the brand color. */
export function ChatBubble({ message, own, pending }: ChatBubbleProps) {
  return (
    <li className={cn("flex items-end gap-2", own ? "flex-row" : "flex-row-reverse")}>
      {!own && (
        <span aria-hidden className="mb-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
          <Headset className="size-4" />
        </span>
      )}
      <div
        className={cn(
          "flex max-w-[82%] flex-col gap-2 px-4 py-2.5 text-sm shadow-sm sm:max-w-[70%]",
          own ? "rounded-2xl rounded-es-md bg-primary text-primary-fg" : "rounded-2xl rounded-ee-md border border-border bg-surface-raised",
          pending && "opacity-70",
        )}
      >
        {!own && <span className="text-xs font-bold text-primary-ink">پشتیبانی</span>}
        {message.body && <p className="leading-7 break-words whitespace-pre-line">{message.body}</p>}
        <ChatAttachments attachments={message.attachments} />
        <span className={cn("flex items-center gap-1 self-end text-[0.68rem]", own ? "text-primary-fg/80" : "text-fg-muted")}>
          {pending ? <LoaderCircle className="size-3 animate-spin" /> : own && <Check className="size-3" />}
          <time dateTime={message.created_at}>{formatTime(message.created_at)}</time>
        </span>
      </div>
    </li>
  );
}
