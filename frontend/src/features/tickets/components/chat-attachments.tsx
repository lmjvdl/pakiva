import { FileText } from "lucide-react";

import { formatFileSize } from "@/lib/format";
import { attachmentHref, isImageName } from "@/features/tickets/lib/chat";
import type { TicketMessage } from "@/features/tickets/schemas";

/** Images as thumbnails, other files as chips; all open the authenticated download in a new tab. */
export function ChatAttachments({ attachments }: { attachments: TicketMessage["attachments"] }) {
  if (attachments.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {attachments.map((file) => (
        <li key={file.id}>
          <a href={attachmentHref(file.id)} target="_blank" rel="noopener noreferrer" className="block">
            {isImageName(file.original_name) ? (
              // eslint-disable-next-line @next/next/no-img-element -- authenticated same-origin image, not optimizable by next/image
              <img src={attachmentHref(file.id)} alt={file.original_name} loading="lazy" className="h-28 max-w-48 rounded-xl border border-border/60 object-cover" />
            ) : (
              <span className="flex items-center gap-2 rounded-xl border border-border/60 bg-surface/60 px-3 py-2 text-xs text-fg">
                <FileText className="size-5 shrink-0 text-primary-ink" />
                <span className="flex min-w-0 flex-col">
                  <span className="max-w-40 truncate font-medium">{file.original_name}</span>
                  <span className="text-fg-muted">{formatFileSize(file.size)}</span>
                </span>
              </span>
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
