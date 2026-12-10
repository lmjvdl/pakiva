"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { useRealtime } from "@/features/admin/lib/realtime/context";

const AUTO_DISMISS_MS = 8000;

/** Fixed banner at the top of the admin panel: every live event queues here until read or timed out. */
export function RealtimeToast() {
  const { events, dismiss } = useRealtime();

  useEffect(() => {
    const timers = events.map((event) =>
      setTimeout(() => dismiss(event.id), AUTO_DISMISS_MS),
    );
    return () => timers.forEach(clearTimeout);
  }, [events, dismiss]);

  if (events.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-0 z-50 flex flex-col items-center gap-2 p-3"
    >
      {events.map((event) => (
        <Link
          key={event.id}
          href={event.url}
          onClick={() => dismiss(event.id)}
          className="animate-fade-up transition-smooth flex w-full max-w-md items-center gap-3 rounded-2xl border border-primary/30 bg-surface-raised p-3 shadow-card hover:-translate-y-0.5"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-ink">
            <Bell className="size-4" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block text-sm">{event.title}</b>
            <span className="block truncate text-xs text-fg-muted">
              {event.message}
            </span>
          </span>
          <button
            type="button"
            aria-label="بستن"
            onClick={(clickEvent) => {
              clickEvent.preventDefault();
              clickEvent.stopPropagation();
              dismiss(event.id);
            }}
            className="shrink-0 rounded-full p-1.5 text-fg-muted hover:bg-surface-sunken"
          >
            ×
          </button>
        </Link>
      ))}
    </div>
  );
}
