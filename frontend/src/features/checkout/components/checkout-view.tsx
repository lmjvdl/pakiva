"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { notify, requestJson } from "@/lib/api/client";
import { ANALYTICS_CURRENCY, track, type AnalyticsItem } from "@/lib/analytics/events";
import { productItem } from "@/lib/analytics/items";
import { cn } from "@/lib/cn";
import { useDelayedFlag } from "@/lib/hooks/use-delayed-flag";
import { strings } from "@/lib/strings";
import { variantLabel } from "@/lib/variant-label";
import { useCart } from "@/features/cart/components/cart-provider";
import { CartSummary } from "@/features/cart/components/cart-summary";
import { DiscountCodeField } from "@/features/checkout/components/discount-code-field";
import { AddressForm } from "@/features/checkout/components/address-form";
import { GatewayPicker } from "@/features/checkout/components/gateway-picker";
import { ShippingSection, type ShippingState } from "@/features/checkout/components/shipping-section";
import type { Cart } from "@/features/cart/schemas";
import { checkoutResultSchema, quoteSchema, type Address } from "@/features/checkout/schemas";
import type { z } from "zod";

type Quote = z.infer<typeof quoteSchema>;
interface QuoteOutcome { key: string; data: Quote | null; message: string }

/** After this long we tell the customer the carrier is slow, so a wait never feels like a freeze. */
const SLOW_QUOTE_MS = 4000;

function shippingState(outcome: QuoteOutcome | null, slow: boolean): ShippingState {
  if (outcome === null) return { kind: "loading", slow };
  const quote = outcome.data;
  if (quote === null) return { kind: "failed", message: outcome.message };
  if (quote.shipping_unavailable) return { kind: "unavailable", message: quote.shipping_message ?? "" };
  return { kind: "ready", options: quote.shipping_options, selectedId: quote.shipping_provider_id, pickup: quote.pickup };
}

const checkoutItems = (lines: Cart["items"]): AnalyticsItem[] =>
  lines.flatMap((line) =>
    line.product
      ? [productItem({ ...line.product, final_price: line.unit_price ?? line.product.final_price }, { quantity: line.quantity ?? 1, variant: line.variant ? variantLabel(line.variant.option_name, line.variant.name) : undefined })]
      : [],
  );

/** Address selection → live shipping quote → payment method → payment redirect. */
export function CheckoutView({ initialAddresses }: { initialAddresses: Address[] }) {
  const { cart, loading, reload } = useCart();
  const [addresses, setAddresses] = useState(initialAddresses);
  const [selected, setSelected] = useState<number | null>(initialAddresses.find((a) => a.is_default)?.id ?? initialAddresses[0]?.id ?? null);
  const [adding, setAdding] = useState(initialAddresses.length === 0);
  const [outcome, setOutcome] = useState<QuoteOutcome | null>(null);
  const [providerId, setProviderId] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [discountCode, setDiscountCode] = useState("");
  /** Provider the customer confirmed in-store pickup for, so changing the method asks again. */
  const [pickupConfirmedFor, setPickupConfirmedFor] = useState<number | null>(null);
  const [paying, setPaying] = useState(false);
  const [gatewayId, setGatewayId] = useState<number | null>(null);

  const requestKey = selected === null || cart.items_count === 0 ? null : `${selected}:${providerId ?? "default"}:${discountCode}:${attempt}`;
  useEffect(() => {
    if (requestKey === null || selected === null) return;
    let active = true;
    void requestJson({ method: "POST", path: "/shop/checkout/quote/", body: { address_id: selected, ...(providerId === null ? {} : { shipping_provider_id: providerId }), ...(discountCode ? { discount_code: discountCode } : {}) }, schema: quoteSchema }).then((result) => {
      if (!active) return;
      setOutcome({ key: requestKey, data: result.ok ? result.data : null, message: result.ok ? "" : result.message });
    });
    return () => {
      active = false;
    };
  }, [requestKey, selected, providerId, discountCode]);

  useEffect(() => {
    /** Coming back from the gateway via the browser's back button restores this page frozen mid-payment. */
    const restored = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setPaying(false);
      setAttempt((count) => count + 1);
      void reload();
    };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, [reload]);

  const current = outcome?.key === requestKey ? outcome : null;
  const quote = current?.data ?? null;
  /** The last known methods stay on screen while a new quote loads, so the list never jumps. */
  const gateways = outcome?.data?.gateways ?? [];
  const gateway = gateways.find((option) => option.id === gatewayId) ?? gateways[0];
  const slow = useDelayedFlag(requestKey !== null && current === null ? requestKey : null, SLOW_QUOTE_MS);
  const pickupConfirmed = quote !== null && pickupConfirmedFor === quote.shipping_provider_id;
  const canPay = quote !== null && gateway !== undefined && !quote.shipping_unavailable && !paying && (quote.pickup === null || pickupConfirmed);
  const retry = () => setAttempt((count) => count + 1);

  const pay = async () => {
    if (selected === null || !quote || quote.shipping_provider_id === null) return;
    setPaying(true);
    track({ name: "begin_checkout", params: { currency: ANALYTICS_CURRENCY, value: gateway?.total ?? quote.total, items: checkoutItems(cart.items) } });
    const result = await requestJson({ method: "POST", path: "/shop/checkout/", body: { address_id: selected, shipping_provider_id: quote.shipping_provider_id, ...(discountCode ? { discount_code: discountCode } : {}), ...(quote.pickup ? { pickup_confirmed: true } : {}), ...(gateway ? { gateway_id: gateway.id } : {}) }, schema: checkoutResultSchema });
    notify(result);
    if (result.ok) {
      window.location.assign(result.data.payment_url);
      return;
    }
    setPaying(false);
    void reload();
  };

  if (loading) return <Skeleton className="h-64 w-full" />;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <section className="flex flex-col gap-3">
        <h2 className="font-bold">{strings.chooseAddress}</h2>
        <ul className="flex flex-col gap-2">
          {addresses.map((address) => (
            <li key={address.id}>
              <label className={cn("transition-smooth flex cursor-pointer gap-3 rounded-card border p-3 text-sm", selected === address.id ? "border-primary bg-primary-soft" : "border-border bg-surface-raised")}>
                <input type="radio" name="address" checked={selected === address.id} onChange={() => { setSelected(address.id); setProviderId(null); }} className="mt-1 accent-primary" />
                <span>
                  <b>{address.title}</b> — {address.receiver_name}
                  <span className="block text-fg-muted">{address.province_name}، {address.city_name}، {address.address_line}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        {adding ? (
          <div className="rounded-card border border-border bg-surface-raised p-4">
            <AddressForm
              onSaved={(address) => {
                setAddresses((list) => [...list, address]);
                setSelected(address.id);
                setProviderId(null);
                setAdding(false);
              }}
            />
          </div>
        ) : (
          <Button variant="soft" onClick={() => setAdding(true)} className="self-start">{strings.addAddress}</Button>
        )}
        {requestKey !== null && (
          <ShippingSection state={shippingState(current, slow)} onSelect={setProviderId} onRetry={retry} pickupConfirmed={pickupConfirmed} onConfirmPickup={(confirmed) => setPickupConfirmedFor(confirmed ? (quote?.shipping_provider_id ?? null) : null)} />
        )}
        <GatewayPicker gateways={gateways} selectedId={gateway?.id ?? null} pending={quote === null} onSelect={setGatewayId} />
      </section>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <CartSummary
          itemsTotal={quote?.items_total ?? cart.items_total}
          insuranceTotal={quote?.insurance_total ?? cart.insurance_total}
          discountAmount={quote?.discount_amount ?? 0}
          gatewayFee={quote === null ? 0 : (gateway?.fee ?? 0)}
          shippingCost={quote?.shipping_cost}
          shippingPayOnDelivery={quote?.shipping_pay_on_delivery ?? false}
          shippingNeedsCoordination={quote?.shipping_needs_coordination ?? false}
          total={quote === null ? cart.total : (gateway?.total ?? quote.total)}
          action={
            <>
              <DiscountCodeField itemsTotal={cart.items_total} code={discountCode} onChange={setDiscountCode} />
              {gateway && (
                <p className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-fg-muted">{strings.payingWith}</span>
                  <b className="min-w-0 text-end">{gateway.title}</b>
                </p>
              )}
              <Button onClick={pay} disabled={!canPay} className="h-12">
                {paying ? strings.redirectingToGateway : strings.payNow}
              </Button>
              {!canPay && !paying && current !== null && <p className="text-center text-xs text-fg-muted">{quote?.pickup ? strings.pickupConfirmRequired : strings.shippingRequiredHint}</p>}
            </>
          }
        />
      </div>
    </div>
  );
}
