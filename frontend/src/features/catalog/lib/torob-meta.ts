import { initialVariant } from "@/features/catalog/lib/variant-choice";
import type { ProductDetail } from "@/features/catalog/schemas";

/**
 * Product meta tags Torob reads from the server-rendered page. Each variant has its own Torob address
 * (`?variant=`), so the tags describe that unit and match the product API: same id, Toman price.
 */
export function torobMeta(product: ProductDetail, requestedVariantId?: number): Record<string, string> {
  const { variants } = product;
  const variant = variants.find((unit) => unit.id === requestedVariantId) ?? initialVariant(variants) ?? variants[0];
  const unit = variant ?? product;
  const label = variant ? [variant.option_name, variant.name].filter(Boolean).join(" · ") : "";
  return {
    product_id: variant ? `${product.id}_${variant.id}` : String(product.id),
    product_name: label ? `${product.title} - ${label}` : product.title,
    product_price: String(unit.final_price),
    availability: unit.in_stock ? "instock" : "outofstock",
    ...(product.warranty_info ? { guarantee: product.warranty_info } : {}),
  };
}
