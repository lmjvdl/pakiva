"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { AddressCard } from "@/features/addresses/components/address-card";
import { AddressForm } from "@/features/checkout/components/address-form";
import { addressSchema, type Address } from "@/features/checkout/schemas";
import { notify, requestJson } from "@/lib/api/client";
import { strings } from "@/lib/strings";

type Editing = Address | "new" | null;

/** Address book: add, edit (unless locked by an active order), delete and pick the default. */
export function AddressManager({ initialAddresses }: { initialAddresses: Address[] }) {
  const [addresses, setAddresses] = useState(initialAddresses);
  const [editing, setEditing] = useState<Editing>(null);

  const reload = async () => {
    const result = await requestJson({ method: "GET", path: "/accounts/addresses/", schema: z.array(addressSchema) });
    if (result.ok) setAddresses(result.data);
  };

  const remove = async (address: Address) => {
    const result = await requestJson({ method: "DELETE", path: `/accounts/addresses/${address.id}/`, schema: z.null() });
    notify(result);
    if (result.ok) await reload();
  };

  const makeDefault = async (address: Address) => {
    const result = await requestJson({ method: "PATCH", path: `/accounts/addresses/${address.id}/`, body: { is_default: true }, schema: addressSchema });
    notify(result);
    if (result.ok) await reload();
  };

  return (
    <div className="flex flex-col gap-4">
      {addresses.length === 0 ? (
        <p className="rounded-card border border-dashed border-border py-12 text-center text-fg-muted">{strings.noAddresses}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {addresses.map((address) => (
            <li key={address.id}>
              <AddressCard address={address} onEdit={setEditing} onDelete={(row) => void remove(row)} onMakeDefault={(row) => void makeDefault(row)} />
            </li>
          ))}
        </ul>
      )}
      <Button onClick={() => setEditing("new")} className="gap-2 self-start">
        <Plus className="size-4" aria-hidden />
        {strings.addAddress}
      </Button>
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? strings.addAddress : strings.editAddress}>
        {editing !== null && (
          <AddressForm
            key={editing === "new" ? "new" : editing.id}
            address={editing === "new" ? undefined : editing}
            onSaved={() => {
              setEditing(null);
              void reload();
            }}
          />
        )}
      </Sheet>
    </div>
  );
}
