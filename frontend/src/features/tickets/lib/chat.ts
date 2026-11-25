import { formatDay } from "@/lib/format";
import type { TicketMessage } from "@/features/tickets/schemas";

export interface DayGroup {
  /** Local calendar day (YYYY-MM-DD) used as a stable key. */
  key: string;
  label: string;
  messages: TicketMessage[];
}

const localDay = (iso: string): string => {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
};

/** Split messages (already time-ordered) into day groups for date separators. */
export function groupMessagesByDay(messages: TicketMessage[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const message of messages) {
    const key = localDay(message.created_at);
    const last = groups.at(-1);
    if (last?.key === key) last.messages.push(message);
    else groups.push({ key, label: formatDay(message.created_at), messages: [message] });
  }
  return groups;
}

export const isImageName = (name: string): boolean => /\.(png|jpe?g|webp)$/i.test(name);

/** Same-origin download route for an attachment (cookie-authenticated BFF). */
export const attachmentHref = (id: number): string => `/bff/support/attachments/${id}/`;
