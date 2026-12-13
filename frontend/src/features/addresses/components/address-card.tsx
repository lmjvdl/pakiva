import { Lock, MapPin, Pencil, Star, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { Address } from "@/features/checkout/schemas";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";

interface AddressCardProps {
  address: Address;
  onEdit: (address: Address) => void;
  onDelete: (address: Address) => void;
  onMakeDefault: (address: Address) => void;
}

/** One saved address with its actions; editing and deleting are disabled while an order is active on it. */
export function AddressCard({ address, onEdit, onDelete, onMakeDefault }: AddressCardProps) {
  const [confirming, setConfirming] = useState(false);
  return (
    <article className={cn("flex flex-col gap-3 rounded-card border bg-surface-raised p-4", address.is_default ? "border-primary" : "border-border")}>
      <header className="flex items-center gap-2">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-ink">
          <MapPin className="size-5" aria-hidden />
        </span>
        <b className="flex-1 truncate">{address.title}</b>
        {address.is_default && <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs text-primary-ink">{strings.defaultAddress}</span>}
      </header>
      <p className="text-sm leading-7 text-fg-muted">
        {address.province_name}، {address.city_name}، {address.address_line}
      </p>
      <p className="flex flex-wrap gap-x-4 text-xs text-fg-muted">
        <span>{address.receiver_name}</span>
        <span dir="ltr">{address.receiver_mobile}</span>
        <span dir="ltr">{address.postal_code}</span>
      </p>
      {address.is_locked && (
        <p className="flex items-start gap-2 rounded-xl bg-warning/15 p-3 text-xs leading-6">
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
          {strings.addressLockedNote}
        </p>
      )}
      <footer className="flex flex-wrap gap-2">
        <Button variant="soft" disabled={address.is_locked} onClick={() => onEdit(address)} className="h-10 gap-1.5 px-4">
          <Pencil className="size-4" aria-hidden />
          {strings.editAddress}
        </Button>
        {!address.is_default && (
          <Button variant="ghost" onClick={() => onMakeDefault(address)} className="h-10 gap-1.5 px-4">
            <Star className="size-4" aria-hidden />
            {strings.makeDefault}
          </Button>
        )}
        {confirming ? (
          <Button variant="ghost" onClick={() => onDelete(address)} className="h-10 px-4 text-danger">{strings.confirmDelete}</Button>
        ) : (
          <Button variant="ghost" disabled={address.is_locked} onClick={() => setConfirming(true)} className="h-10 gap-1.5 px-4 text-danger">
            <Trash2 className="size-4" aria-hidden />
            {strings.deleteAddress}
          </Button>
        )}
      </footer>
    </article>
  );
}
