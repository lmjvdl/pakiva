"use client";

import { useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { notify, postJson } from "@/lib/api/client";
import { strings } from "@/lib/strings";

/** One-tap opt-out from the link in a promotional SMS (the signed token is the credential). */
export function UnsubscribeAction({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    const result = await postJson("/marketing/unsubscribe/", { token }, z.null());
    setBusy(false);
    notify(result);
    if (result.ok) setDone(true);
  };

  return (
    <Button type="button" disabled={busy || done} onClick={submit} className="h-12 w-full">
      {done ? strings.unsubscribeDone : strings.unsubscribeAction}
    </Button>
  );
}
