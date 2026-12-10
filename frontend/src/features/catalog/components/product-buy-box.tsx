import type { ReactNode } from "react";
import { PackageCheck, ShieldCheck, Truck } from "lucide-react";

import { Price } from "@/components/ui/price";
import { formatRial } from "@/lib/format";
import { strings } from "@/lib/strings";
import { ProductPurchase } from "@/features/catalog/components/product-purchase";
import type { ProductDetail } from "@/features/catalog/schemas";

const assurances = [
  { icon: ShieldCheck, text: strings.guaranteeOriginal },
  { icon: Truck, text: strings.shipNationwide },
  { icon: PackageCheck, text: strings.inStockNow },
] as const;

/** Price, color picker and add-to-cart; sticks beside the content while scrolling on desktop. */
export function ProductBuyBox({ product, returnNote }: { product: ProductDetail; returnNote?: ReactNode }) {
  return (
    <aside className="flex flex-col gap-4 rounded-card border border-border bg-surface-raised p-4 shadow-card lg:sticky lg:top-24 lg:p-5">
      <Price price={product.price} finalPrice={product.final_price} discountPercent={product.discount_percent} size="lg" />
      {product.insurance_cost > 0 && (
        <p className="text-sm text-fg-muted">
          {strings.insurance}: {formatRial(product.insurance_cost)}
        </p>
      )}
      <ProductPurchase product={product} />
      {returnNote}
      <ul className="hidden flex-col gap-2.5 border-t border-border pt-4 text-xs text-fg-muted lg:flex">
        {assurances.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-2">
            <Icon aria-hidden className="size-4 shrink-0 text-primary-ink" />
            {text}
          </li>
        ))}
      </ul>
    </aside>
  );
}
