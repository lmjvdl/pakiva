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
    <label className="flex cursor-pointer items-start gap-3 rounded-card border border-border bg-surface-raised p-4 text-sm">
      <input type="checkbox" checked={subscribed} onChange={(event) => change(event.target.checked)} className="mt-1 size-5 accent-primary" />
      <span>
        <span className="block font-medium">{strings.marketingConsentTitle}</span>
        <span className="mt-1 block text-xs text-fg-muted">{strings.marketingConsentHint}</span>
      </span>
    </label>
  );
}
