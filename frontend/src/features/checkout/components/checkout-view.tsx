"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { notify, requestJson } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";
import { useCart } from "@/features/cart/components/cart-provider";
import { CartSummary } from "@/features/cart/components/cart-summary";
import { AddressForm } from "@/features/checkout/components/address-form";
import { checkoutResultSchema, quoteSchema, type Address } from "@/features/checkout/schemas";
import type { z } from "zod";

type Quote = z.infer<typeof quoteSchema>;

/** Address selection → live shipping quote → payment redirect. */
export function CheckoutView({ initialAddresses }: { initialAddresses: Address[] }) {
  const { cart, loading, reload } = useCart();
  const [addresses, setAddresses] = useState(initialAddresses);
  const [selected, setSelected] = useState<number | null>(initialAddresses.find((a) => a.is_default)?.id ?? initialAddresses[0]?.id ?? null);
  const [adding, setAdding] = useState(initialAddresses.length === 0);
  const [quoteState, setQuoteState] = useState<{ addressId: number; data: Quote | null } | null>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (selected === null || cart.items_count === 0) return;
    let active = true;
    void requestJson({ method: "POST", path: "/shop/checkout/quote/", body: { address_id: selected }, schema: quoteSchema }).then((result) => {
      if (!active) return;
      setQuoteState({ addressId: selected, data: result.ok ? result.data : null });
      if (!result.ok) notify(result);
    });
    return () => {
      active = false;
    };
  }, [selected, cart.items_count]);

  const quote = quoteState?.addressId === selected ? quoteState.data : null;
  const quoting = selected !== null && quoteState?.addressId !== selected;

  const pay = async () => {
    if (selected === null) return;
    setPaying(true);
    const result = await requestJson({ method: "POST", path: "/shop/checkout/", body: { address_id: selected }, schema: checkoutResultSchema });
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
                <input type="radio" name="address" checked={selected === address.id} onChange={() => setSelected(address.id)} className="mt-1 accent-primary" />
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
                setAdding(false);
              }}
            />
          </div>
        ) : (
          <Button variant="soft" onClick={() => setAdding(true)} className="self-start">{strings.addAddress}</Button>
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
