import type { ProductListItem } from "@/features/catalog/schemas";

import type { AnalyticsItem } from "./events";

/** Maps a catalog product (optionally one color variant) to a GA4 item. */
export function productItem(
  product: Pick<ProductListItem, "id" | "title" | "final_price" | "brand" | "category">,
  options: { quantity?: number; variant?: string } = {},
): AnalyticsItem {
  return {
    item_id: String(product.id),
    item_name: product.title,
    item_brand: product.brand?.name,
    item_category: product.category.name,
    item_variant: options.variant,
    price: product.final_price,
    quantity: options.quantity ?? 1,
  };
}
