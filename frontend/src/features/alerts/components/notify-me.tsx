"use client";

import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { notify, requestJson } from "@/lib/api/client";
import { strings } from "@/lib/strings";

const alertSchema = z.object({ id: z.number() });
const UNAUTHENTICATED = 401;

/** Asks the shop to text the customer when this product is back in stock (sold out) or gets cheaper (in stock). */
export function NotifyMe({ productId, inStock }: { productId: number; inStock: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    setBusy(true);
    const result = await requestJson({
      method: "POST", path: "/alerts/", schema: alertSchema,
      body: { product_id: productId, kind: inStock ? "price_drop" : "back_in_stock" },
    });
    setBusy(false);
    if (!result.ok && result.status === UNAUTHENTICATED) {
      router.push("/login");
      return;
    }
    notify(result);
    if (result.ok) setDone(true);
  };

  return (
    <Button type="button" variant="soft" disabled={busy || done} onClick={submit} className="h-11 w-full">
      <Bell className="size-4" />
      {inStock ? strings.notifyOnPriceDrop : strings.notifyWhenInStock}
    </Button>
  );
}
