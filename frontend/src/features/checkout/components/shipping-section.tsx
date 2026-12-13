import { Loader2, RotateCw, TriangleAlert, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { strings } from "@/lib/strings";
import { ShippingOptions } from "@/features/checkout/components/shipping-options";
import { PickupPanel } from "@/features/checkout/components/pickup-panel";
import type { FallbackOption, Pickup, ShippingOption } from "@/features/checkout/schemas";

export type ShippingState =
  | { kind: "loading"; slow: boolean }
  | { kind: "ready"; options: ShippingOption[]; selectedId: number | null; payOnDelivery: boolean; note: string | null; pickup: Pickup | null }
  | { kind: "unavailable"; message: string; fallback: FallbackOption | null }
  | { kind: "failed"; message: string };

interface ShippingSectionProps {
  state: ShippingState;
  onSelect: (id: number) => void;
  onRetry: () => void;
  onChooseFallback: (id: number) => void;
  onBackToCarrier: () => void;
  pickupConfirmed: boolean;
  onConfirmPickup: (confirmed: boolean) => void;
}

const panel = "flex flex-col gap-3 rounded-card border p-4 text-sm";

function Loading({ slow }: { slow: boolean }) {
  return (
    <div role="status" aria-live="polite" className={`${panel} border-border bg-surface-raised`}>
      <div className="flex items-center gap-3">
        <Loader2 className="size-5 shrink-0 text-primary motion-safe:animate-spin" aria-hidden />
        <div>
          <p className="font-bold">{strings.shippingLoadingTitle}</p>
          <p className="text-fg-muted">{strings.shippingLoadingHint}</p>
        </div>
      </div>
      {slow && <p className="rounded-xl bg-warning/15 p-3">{strings.shippingSlowHint}</p>}
    </div>
  );
}

function Problem({ title, message, onRetry, fallback, onChooseFallback }: { title: string; message: string; onRetry: () => void; fallback?: FallbackOption | null; onChooseFallback: (id: number) => void }) {
  return (
    <div role="alert" className={`${panel} border-warning bg-warning/10`}>
      <div className="flex items-start gap-3">
        <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
        <div>
          <p className="font-bold">{title}</p>
          <p className="mt-1 text-fg-muted">{message}</p>
        </div>
      </div>
      <Button onClick={onRetry} className="h-12 w-full"><RotateCw className="size-4" aria-hidden />{strings.shippingRetry}</Button>
      {fallback && (
        <>
          <p className="text-center text-xs text-fg-muted">{strings.shippingOr}</p>
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-raised p-3">
            <div className="flex items-start gap-3">
              <Truck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="font-bold">{fallback.title}</p>
                <p className="mt-1 text-fg-muted">{fallback.note}</p>
              </div>
            </div>
            <Button variant="soft" onClick={() => onChooseFallback(fallback.id)} className="w-full">{strings.shippingUseFallback}</Button>
          </div>
        </>
      )}
    </div>
  );
}

/** Everything the customer sees about shipping: waiting, the choices, or a clear way forward when the carrier is down. */
export function ShippingSection({ state, onSelect, onRetry, onChooseFallback, onBackToCarrier, pickupConfirmed, onConfirmPickup }: ShippingSectionProps) {
  if (state.kind === "loading") return <Loading slow={state.slow} />;
  if (state.kind === "unavailable") return <Problem title={strings.shippingUnavailableTitle} message={state.message} onRetry={onRetry} fallback={state.fallback} onChooseFallback={onChooseFallback} />;
  if (state.kind === "failed") return <Problem title={strings.shippingFailedTitle} message={state.message} onRetry={onRetry} onChooseFallback={onChooseFallback} />;
  if (state.payOnDelivery) {
    return (
      <div className={`${panel} border-primary bg-primary-soft`}>
        <div className="flex items-start gap-3">
          <Truck className="mt-0.5 size-5 shrink-0 text-primary-ink" aria-hidden />
          <p>{state.note}</p>
        </div>
        <Button variant="ghost" onClick={onBackToCarrier} className="w-full">{strings.shippingBackToCarrier}</Button>
      </div>
    );
  }
  if (state.selectedId === null) return null;
  return (
    <div className="flex flex-col gap-3">
      <ShippingOptions options={state.options} selectedId={state.selectedId} onSelect={onSelect} />
      {state.pickup && <PickupPanel pickup={state.pickup} confirmed={pickupConfirmed} onConfirm={onConfirmPickup} />}
    </div>
  );
}
