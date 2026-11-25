"use client";

import { Star } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { notify, requestJson } from "@/lib/api/client";
import { strings } from "@/lib/strings";
import { ChatBubble } from "@/features/tickets/components/chat-bubble";
import { ChatComposer } from "@/features/tickets/components/chat-composer";
import { TicketStatusBadge } from "@/features/tickets/components/ticket-status-badge";
import { groupMessagesByDay } from "@/features/tickets/lib/chat";
import { ticketDetailSchema, type TicketDetail, type TicketMessage } from "@/features/tickets/schemas";

const POLL_MS = 10_000;

/** Ticket conversation as a chat: bubbles, day separators, sticky composer, live updates while the tab is visible. */
export function TicketChat({ initial }: { initial: TicketDetail }) {
  const [ticket, setTicket] = useState(initial);
  const [pending, setPending] = useState<TicketMessage[]>([]);
  const list = useRef<HTMLDivElement>(null);
  const base = `/support/tickets/${ticket.number}`;
  const closed = ticket.status === "closed";

  const messages = [...ticket.messages, ...pending];
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    const element = list.current;
    if (!element) return;
    if (typeof element.scrollTo === "function") element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
    else element.scrollTop = element.scrollHeight;
  }, [lastId, messages.length]);

  useEffect(() => {
    if (closed) return;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      const result = await requestJson({ method: "GET", path: base, schema: ticketDetailSchema });
      if (result.ok) setTicket(result.data);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [base, closed]);

  const send = useCallback(
    async (body: string, files: File[]): Promise<boolean> => {
      const temporary: TicketMessage = {
        id: -Date.now(), body, is_staff: false, is_internal: false, created_at: new Date().toISOString(),
        attachments: files.map((file, index) => ({ id: -index - 1, original_name: file.name, size: file.size, url: "" })),
      };
      setPending((items) => [...items, temporary]);
      const form = new FormData();
      form.set("body", body || "📎");
      for (const file of files) form.append("attachments", file);
      const result = await requestJson({ method: "POST", path: `${base}/reply/`, body: form, schema: ticketDetailSchema });
      setPending((items) => items.filter((item) => item.id !== temporary.id));
      if (result.ok) setTicket(result.data);
      else notify(result);
      return result.ok;
    },
    [base],
  );

  const act = async (action: "close" | "reopen" | "rate", payload?: unknown) => {
    const result = await requestJson({ method: "POST", path: `${base}/${action}/`, body: payload, schema: ticketDetailSchema });
    notify(result);
    if (result.ok) setTicket(result.data);
  };

  return (
    <section className="mx-auto flex w-full h-[calc(100dvh-13rem)] min-h-[28rem] max-w-3xl flex-col overflow-hidden rounded-card border border-border bg-surface-sunken shadow-card lg:h-[calc(100dvh-11rem)]">
      <header className="flex items-center justify-between gap-3 border-b border-border bg-surface-raised px-4 py-3">
        <div className="min-w-0">
          <h1 className="truncate font-black">{ticket.subject}</h1>
          <p className="truncate text-xs text-fg-muted">
            {strings.ticketNumber}: <span dir="ltr">{ticket.number}</span> · {ticket.department}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <TicketStatusBadge ticket={ticket} />
          {!closed && (
            <Button variant="ghost" onClick={() => act("close")} className="h-9 px-3 text-xs">
              {strings.closeTicket}
            </Button>
          )}
        </div>
      </header>

      <div ref={list} className="flex-1 overflow-y-auto px-3 py-4 sm:px-5" role="log" aria-live="polite" aria-label="گفتگوی تیکت">
        {groupMessagesByDay([...ticket.messages, ...pending]).map((group) => (
          <div key={group.key} className="mb-4">
            <p className="mb-3 flex justify-center">
              <span className="rounded-full bg-surface-raised px-3 py-1 text-[0.7rem] text-fg-muted shadow-sm">{group.label}</span>
            </p>
            <ul className="flex flex-col gap-2.5">
              {group.messages.map((message) => (
                <ChatBubble key={message.id} message={message} own={!message.is_staff} pending={message.id < 0} />
              ))}
            </ul>
          </div>
        ))}
        {ticket.status === "answered" && (
          <p className="mt-2 text-center text-xs text-fg-muted">پشتیبانی پاسخ داده است. اگر مشکل حل شد می‌توانید تیکت را ببندید.</p>
        )}
      </div>

      {closed ? (
        <footer className="flex flex-col items-center gap-3 border-t border-border bg-surface-raised p-4 text-center text-sm">
          <p className="text-fg-muted">{strings.ticketClosedHint}</p>
          <Button variant="soft" onClick={() => act("reopen")}>{strings.reopenTicket}</Button>
          {ticket.rating === null && (
            <div className="flex items-center gap-1" role="group" aria-label={strings.rateTicket}>
              <span className="me-2 text-xs">{strings.rateTicket}</span>
              {[1, 2, 3, 4, 5].map((value) => (
                <button key={value} type="button" aria-label={String(value)} onClick={() => act("rate", { rating: value })} className="transition-smooth hover:scale-110">
                  <Star className="size-6 text-accent" />
                </button>
              ))}
            </div>
          )}
        </footer>
      ) : (
        <ChatComposer onSend={send} />
      )}
    </section>
  );
}
