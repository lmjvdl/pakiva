import { ShieldCheck, Truck } from "lucide-react";

import { FreightContact } from "@/components/ui/freight-contact";
import type { ProductDetail } from "@/features/catalog/schemas";

/** Warranty line and, for freight products, why no shipping price is shown and how to arrange delivery. */
export function ProductShippingNote({ product }: { product: Pick<ProductDetail, "warranty_info" | "special_shipping"> }) {
  const { warranty_info: warranty, special_shipping: special } = product;
  if (!warranty && !special) return null;
  return (
    <div className="flex flex-col gap-2 text-xs">
      {warranty && (
        <p className="flex items-center gap-2 rounded-card border border-border bg-surface-raised p-3">
          <ShieldCheck className="size-5 shrink-0 text-primary" aria-hidden />
          {warranty}
        </p>
      )}
      {special && (
        <div className="flex items-start gap-2 rounded-card border border-primary bg-primary-soft p-3 text-primary-ink">
          <Truck className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <p className="font-bold">{special.title}</p>
            <p className="mt-1">{special.note}</p>
          </div>
        </div>
      )}
      {special?.needs_coordination && <FreightContact stage="before" />}
    </div>
  );
}
