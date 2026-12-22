import { Info } from "lucide-react";

import { formatNumber, formatToman } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { PaymentGatewayOption } from "@/features/checkout/schemas";

interface GatewayFeePanelProps {
  gateway: PaymentGatewayOption;
  /** A method without commission the customer can switch to. */
  freeAlternative: PaymentGatewayOption | undefined;
  onSelect: (id: number) => void;
}

/** Explains why this payment method costs more: the reason, the exact amount and the way to avoid it. */
export function GatewayFeePanel({ gateway, freeAlternative, onSelect }: GatewayFeePanelProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-warning/60 bg-warning/10 p-3 text-sm">
      <div className="flex items-start gap-2">
        <Info aria-hidden className="mt-1 size-4 shrink-0" />
        <div>
          <p className="font-bold">{strings.gatewayFeeWhy}</p>
          <p className="mt-1 leading-7 text-fg-muted">{gateway.fee_note || strings.gatewayFeeNote}</p>
        </div>
      </div>
      <dl className="flex flex-col gap-1.5 border-t border-warning/40 pt-3">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-fg-muted">{strings.gatewayFeeShare(formatNumber(Number(gateway.fee_percent)))}</dt>
          <dd className="font-bold">{formatToman(gateway.fee)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-fg-muted">{strings.gatewayTotal}</dt>
          <dd className="font-bold">{formatToman(gateway.total)}</dd>
        </div>
      </dl>
      {freeAlternative && (
        <button type="button" onClick={() => onSelect(freeAlternative.id)} className="transition-smooth min-h-11 self-start text-start text-sm font-bold text-primary-ink underline underline-offset-4 hover:opacity-70">
          {strings.gatewayAvoidFee(freeAlternative.title)}
        </button>
      )}
    </div>
  );
}
