"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

import { notify, requestJson } from "@/lib/api/client";
import { strings } from "@/lib/strings";

const consentSchema = z.object({ is_subscribed: z.boolean() });

/** Opt-in/opt-out switch for promotional SMS, stored with a timestamp on the backend. */
export function ConsentToggle() {
  const [subscribed, setSubscribed] = useState<boolean | null>(null);

  useEffect(() => {
    requestJson({ method: "GET", path: "/marketing/consent/", schema: consentSchema }).then((result) => {
      if (result.ok) setSubscribed(result.data.is_subscribed);
    });
  }, []);

  const change = async (next: boolean) => {
    const result = await requestJson({ method: "PUT", path: "/marketing/consent/", body: { is_subscribed: next }, schema: consentSchema });
    notify(result);
    if (result.ok) setSubscribed(result.data.is_subscribed);
  };

  if (subscribed === null) return null;
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-3xl border border-border bg-surface-raised p-4 shadow-card">
      <span className="flex-1">
        <span className="block text-sm font-medium">{strings.marketingConsentTitle}</span>
        <span className="mt-1 block text-xs text-fg-muted">{strings.marketingConsentHint}</span>
      </span>
      <input type="checkbox" role="switch" checked={subscribed} onChange={(event) => change(event.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-7 w-12 shrink-0 rounded-full bg-border transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2 peer-checked:[&>span]:-translate-x-5 motion-reduce:transition-none"
      >
        <span className="absolute start-0.5 top-0.5 size-6 rounded-full bg-surface-raised shadow-card transition-transform motion-reduce:transition-none" />
      </span>
    </label>
  );
}
