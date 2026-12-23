import type { ReactNode } from "react";

import { formatToman } from "@/lib/format";
import { strings } from "@/lib/strings";
import { ProductShippingNote } from "@/features/catalog/components/product-shipping-note";
import { ProductPurchase } from "@/features/catalog/components/product-purchase";
import type { ProductDetail } from "@/features/catalog/schemas";

/** Price, color picker and add-to-cart; sticks beside the content while scrolling on desktop. */
export function ProductBuyBox({ product, requestedVariantId, returnNote }: { product: ProductDetail; requestedVariantId?: number; returnNote?: ReactNode }) {
  return (
    <aside className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-3.5 shadow-card lg:sticky lg:top-24">
      <ProductPurchase product={product} requestedVariantId={requestedVariantId}>
        {product.insurance_cost > 0 && (
          <p className="text-sm text-fg-muted">
            {strings.insurance}: {formatToman(product.insurance_cost)}
          </p>
        )}
      </ProductPurchase>
      <ProductShippingNote product={product} />
      {returnNote}
    </aside>
  );
}
