import { Check } from "lucide-react";

import { cn } from "@/lib/cn";
import { formatToman } from "@/lib/format";
import { strings } from "@/lib/strings";
import { GatewayFeePanel } from "@/features/checkout/components/gateway-fee-panel";
import { GatewayLogo } from "@/features/checkout/components/gateway-logo";
import type { PaymentGatewayOption } from "@/features/checkout/schemas";

interface GatewayCardProps {
  gateway: PaymentGatewayOption;
  selected: boolean;
  /** Amounts are being recalculated, so the old ones are dimmed. */
  pending: boolean;
  freeAlternative: PaymentGatewayOption | undefined;
  onSelect: (id: number) => void;
}

const detailLines = (details: string): string[] => details.split("\n").map((line) => line.trim()).filter(Boolean);

/** One payment method: logo, what it is and its commission at a glance; the details open when it is chosen. */
export function GatewayCard({ gateway, selected, pending, freeAlternative, onSelect }: GatewayCardProps) {
  const lines = detailLines(gateway.details);
  const hasFee = gateway.fee > 0;
  return (
    <div className={cn("transition-smooth rounded-card border has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary", selected ? "border-primary bg-primary-soft" : "border-border bg-surface-raised hover:border-primary")}>
      <label className="flex cursor-pointer items-center gap-3 p-3 sm:p-4">
        <input type="radio" name="gateway" checked={selected} onChange={() => onSelect(gateway.id)} className="sr-only" aria-label={gateway.title} aria-describedby={`gateway-${gateway.id}`} />
        <GatewayLogo gateway={gateway} />
        <span id={`gateway-${gateway.id}`} className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm font-bold sm:text-base">{gateway.title}</span>
          {gateway.description && <span className="text-xs leading-6 text-fg-muted sm:text-sm">{gateway.description}</span>}
          <span className={cn("transition-smooth w-fit rounded-full px-2.5 py-0.5 text-xs font-bold", hasFee ? "bg-warning/20" : "bg-success/15", pending && "opacity-50")}>
            {hasFee ? strings.gatewayFeeBadge(formatToman(gateway.fee)) : strings.gatewayNoFee}
          </span>
        </span>
        <span aria-hidden className={cn("transition-smooth flex size-6 shrink-0 items-center justify-center rounded-full border", selected ? "border-primary bg-primary text-primary-fg" : "border-border")}>
          {selected && <Check className="size-4" />}
        </span>
      </label>
      {selected && (lines.length > 0 || hasFee) && (
        <div className={cn("animate-fade-up flex flex-col gap-3 px-3 pb-3 sm:px-4 sm:pb-4", pending && "opacity-50")}>
          {lines.length > 0 && (
            <ul className="flex flex-col gap-1.5 border-t border-border pt-3 text-sm leading-7">
              {lines.map((line) => (
                <li key={line} className="flex items-start gap-2"><Check aria-hidden className="mt-1.5 size-4 shrink-0 text-success" />{line}</li>
              ))}
            </ul>
          )}
          {hasFee && <GatewayFeePanel gateway={gateway} freeAlternative={freeAlternative} onSelect={onSelect} />}
        </div>
      )}
    </div>
  );
}
