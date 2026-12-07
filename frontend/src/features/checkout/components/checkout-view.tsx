"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { notify, requestJson } from "@/lib/api/client";
import { ANALYTICS_CURRENCY, track, type AnalyticsItem } from "@/lib/analytics/events";
import { productItem } from "@/lib/analytics/items";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";
import { useCart } from "@/features/cart/components/cart-provider";
import { CartSummary } from "@/features/cart/components/cart-summary";
import { AddressForm } from "@/features/checkout/components/address-form";
import { ShippingOptions } from "@/features/checkout/components/shipping-options";
import type { Cart } from "@/features/cart/schemas";
import { checkoutResultSchema, quoteSchema, type Address } from "@/features/checkout/schemas";
import type { z } from "zod";

type Quote = z.infer<typeof quoteSchema>;

const checkoutItems = (lines: Cart["items"]): AnalyticsItem[] =>
  lines.flatMap((line) =>
    line.product
      ? [productItem({ ...line.product, final_price: line.unit_price ?? line.product.final_price }, { quantity: line.quantity ?? 1, variant: line.variant?.name })]
      : [],
  );

/** Address selection → live shipping quote → payment redirect. */
export function CheckoutView({ initialAddresses }: { initialAddresses: Address[] }) {
  const { cart, loading, reload } = useCart();
  const [addresses, setAddresses] = useState(initialAddresses);
  const [selected, setSelected] = useState<number | null>(initialAddresses.find((a) => a.is_default)?.id ?? initialAddresses[0]?.id ?? null);
  const [adding, setAdding] = useState(initialAddresses.length === 0);
  const [quoteState, setQuoteState] = useState<{ addressId: number; providerId: number | null; data: Quote | null } | null>(null);
  const [providerId, setProviderId] = useState<number | null>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (selected === null || cart.items_count === 0) return;
    let active = true;
    void requestJson({ method: "POST", path: "/shop/checkout/quote/", body: { address_id: selected, ...(providerId === null ? {} : { shipping_provider_id: providerId }) }, schema: quoteSchema }).then((result) => {
      if (!active) return;
      setQuoteState({ addressId: selected, providerId, data: result.ok ? result.data : null });
      if (!result.ok) notify(result);
    });
    return () => {
      active = false;
    };
  }, [selected, providerId, cart.items_count]);

  const quote = quoteState?.addressId === selected ? quoteState.data : null;
  const quoting = selected !== null && (quoteState?.addressId !== selected || quoteState.providerId !== providerId);

  const pay = async () => {
    if (selected === null) return;
    setPaying(true);
    track({ name: "begin_checkout", params: { currency: ANALYTICS_CURRENCY, value: quote?.total ?? cart.total, items: checkoutItems(cart.items) } });
    const result = await requestJson({ method: "POST", path: "/shop/checkout/", body: { address_id: selected, ...(quote ? { shipping_provider_id: quote.shipping_provider_id } : {}) }, schema: checkoutResultSchema });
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
              onCreated={(address) => {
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
        {quote && quote.shipping_options.length > 1 && (
          <ShippingOptions options={quote.shipping_options} selectedId={quote.shipping_provider_id} onSelect={setProviderId} />
        )}
      </section>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <CartSummary
          itemsTotal={quote?.items_total ?? cart.items_total}
          insuranceTotal={quote?.insurance_total ?? cart.insurance_total}
          shippingCost={quote?.shipping_cost}
          total={quote?.total ?? cart.total}
          action={
            <Button onClick={pay} disabled={!quote || quoting || paying} className="h-12">
              {strings.payNow}
            </Button>
          }
        />
      </div>
    </div>
  );
}
