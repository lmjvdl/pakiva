"use client";

import { Store } from "lucide-react";

import { pageSchema } from "@/features/community/schemas";
import { usePrivateData } from "@/features/community/lib/private-data";
import { formatDay } from "@/lib/format";
import { strings } from "@/lib/strings";
import { myFeedbackSchema } from "@/features/feedback/schemas";

const listSchema = pageSchema(myFeedbackSchema);

/** A signed-in sender's earlier messages with their status and the store's answer. Renders nothing for guests or when empty. */
export function MyFeedback({ refreshKey }: { refreshKey: number }) {
  const { state } = usePrivateData(`/feedback/mine/?v=${refreshKey}`, listSchema);
  if (state.status !== "ready" || state.data.results.length === 0) return null;
  return (
    <section aria-labelledby="my-feedback" className="flex flex-col gap-3">
      <h2 id="my-feedback" className="text-lg font-black">{strings.feedbackMine}</h2>
      <ul className="flex flex-col gap-3">
        {state.data.results.map((item) => (
          <li key={item.code} className="flex flex-col gap-2 rounded-card border border-border bg-surface-raised p-4 text-sm">
            <p className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
              <b className="text-fg">{item.kind_label}</b>· {item.topic_label}· {formatDay(item.created_at)}
              <span className="ms-auto rounded-full bg-surface-sunken px-2.5 py-1">{item.status_label}</span>
            </p>
            <p className="leading-7 whitespace-pre-line">{item.message}</p>
            {item.response && (
              <div className="rounded-xl bg-primary-soft p-3">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-primary-ink"><Store className="size-4" aria-hidden />{strings.feedbackStoreResponse}</p>
                <p className="leading-7 whitespace-pre-line">{item.response}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
