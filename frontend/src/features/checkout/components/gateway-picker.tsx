"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";

import { MediaImage } from "@/components/ui/media-image";
import { requestJson } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";
import { paymentGatewaysSchema, type PaymentGatewayOption } from "@/features/checkout/schemas";

interface GatewayPickerProps {
  selectedId: number | null;
  onSelect: (id: number) => void;
}

function GatewayCard({ gateway, selected, onSelect }: { gateway: PaymentGatewayOption; selected: boolean; onSelect: () => void }) {
  const hasFee = Number(gateway.fee_percent) > 0;
  return (
    <label className={cn("transition-smooth relative flex cursor-pointer items-center gap-3 rounded-card border p-3 active:scale-[0.99]", selected ? "border-primary bg-primary-soft ring-2 ring-primary" : "border-border bg-surface-raised hover:border-primary")}>
      <input type="radio" name="gateway" checked={selected} onChange={onSelect} className="sr-only" aria-label={gateway.title} />
      <span className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-border bg-surface">
        <MediaImage src={gateway.icon} alt="" sizes="48px" fit="contain" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm font-bold">{gateway.title}</span>
        {hasFee && <span className="text-xs text-fg-muted">{strings.gatewayFeeNote}</span>}
      </span>
      <span className={cn("transition-smooth flex size-6 shrink-0 items-center justify-center rounded-full border", selected ? "border-primary bg-primary text-primary-fg" : "border-border")} aria-hidden>
        {selected && <Check className="size-4" />}
      </span>
    </label>
  );
}

/** Lets the customer pick the payment gateway when several are active; a single gateway is used silently (just the pay button). */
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
      <div className="grid gap-2 sm:grid-cols-2">
        {gateways.map((gateway) => (
          <GatewayCard key={gateway.id} gateway={gateway} selected={selectedId === gateway.id} onSelect={() => onSelect(gateway.id)} />
        ))}
      </div>
    </fieldset>
  );
}
