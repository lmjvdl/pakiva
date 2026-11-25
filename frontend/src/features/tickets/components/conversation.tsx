import { Paperclip } from "lucide-react";

import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { TicketMessage } from "@/features/tickets/schemas";

/** Chat-style message list: customer on the start side, support on the end side. */
export function Conversation({ messages }: { messages: TicketMessage[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {messages.map((message) => (
        <li key={message.id} className={cn("flex", message.is_staff ? "justify-end" : "justify-start")}>
          <div
            className={cn(
              "flex max-w-[85%] flex-col gap-2 rounded-2xl p-3 text-sm",
              message.is_staff ? "rounded-es-sm bg-primary-soft" : "rounded-ee-sm border border-border bg-surface-raised",
            )}
          >
            <span className="text-xs font-medium text-fg-muted">{message.is_staff ? strings.supportTeam : strings.you}</span>
            <p className="leading-7 whitespace-pre-line">{message.body}</p>
            {message.attachments.map((file) => (
              <a key={file.id} href={`/bff/support/attachments/${file.id}/`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-primary">
                <Paperclip className="size-3" />
                {file.original_name}
              </a>
            ))}
            <time dateTime={message.created_at} className="text-[0.7rem] text-fg-muted">{formatDateTime(message.created_at)}</time>
          </div>
        </li>
      ))}
    </ul>
  );
}
