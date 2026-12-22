import { strings } from "@/lib/strings";
import { GatewayCard } from "@/features/checkout/components/gateway-card";
import type { PaymentGatewayOption } from "@/features/checkout/schemas";

interface GatewayPickerProps {
  gateways: PaymentGatewayOption[];
  selectedId: number | null;
  pending: boolean;
  onSelect: (id: number) => void;
}

/** Payment methods the order can be paid with, each with its explanation and exact commission. */
export function GatewayPicker({ gateways, selectedId, pending, onSelect }: GatewayPickerProps) {
  if (gateways.length === 0) return null;
  const free = gateways.find((gateway) => gateway.fee === 0);
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="font-bold">{strings.choosePaymentGateway}</legend>
      {gateways.length > 1 && <p className="mb-1 text-sm text-fg-muted">{strings.choosePaymentGatewayHint}</p>}
      {gateways.map((gateway) => (
        <GatewayCard key={gateway.id} gateway={gateway} selected={gateway.id === selectedId} pending={pending} freeAlternative={free} onSelect={onSelect} />
      ))}
    </fieldset>
  );
}
