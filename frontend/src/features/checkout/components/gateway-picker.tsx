"use client";

import { useEffect, useState } from "react";

import { requestJson } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";
import { paymentGatewaysSchema, type PaymentGatewayOption } from "@/features/checkout/schemas";

interface GatewayPickerProps {
  selectedId: number | null;
  onSelect: (id: number) => void;
}

/** Lets the customer pick the payment gateway; the backend lists the default one first and it is preselected. */
export function GatewayPicker({ selectedId, onSelect }: GatewayPickerProps) {
  const [gateways, setGateways] = useState<PaymentGatewayOption[]>([]);

  useEffect(() => {
    let active = true;
    void requestJson({ method: "GET", path: "/payments/gateways/", schema: paymentGatewaysSchema }).then((result) => {
      if (!active || !result.ok) return;
      setGateways(result.data);
      const first = result.data[0];
      if (first) onSelect(first.id);
    });
    return () => {
      active = false;
    };
    // The list is loaded once; onSelect only seeds the default choice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gateways.length < 2) return null;
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-bold">{strings.choosePaymentGateway}</legend>
      {gateways.map((gateway) => (
        <label key={gateway.id} className={cn("transition-smooth flex cursor-pointer items-center gap-3 rounded-card border p-3 text-sm", selectedId === gateway.id ? "border-primary bg-primary-soft" : "border-border bg-surface-raised")}>
          <input type="radio" name="gateway" checked={selectedId === gateway.id} onChange={() => onSelect(gateway.id)} className="accent-primary" />
          {gateway.title}
        </label>
      ))}
    </fieldset>
  );
}
