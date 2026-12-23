import type { ProductVariant } from "@/features/catalog/schemas";

/** Variety names in display order, each once; empty when the product is only divided by color. */
export const optionNames = (variants: ProductVariant[]): string[] => [...new Set(variants.map((variant) => variant.option_name).filter(Boolean))];

/** The unit to select after picking another variety: the same color when it is available there, else the first one in stock. */
export function variantInOption(variants: ProductVariant[], option: string, color: string): ProductVariant | null {
  const units = variants.filter((variant) => variant.option_name === option);
  return units.find((unit) => unit.in_stock && unit.name === color) ?? units.find((unit) => unit.in_stock) ?? units[0] ?? null;
}

/** The unit a product page opens with: the one its address asks for (`?variant=`) when available, else the first one in stock. */
export const initialVariant = (variants: ProductVariant[], requestedId?: number): ProductVariant | null =>
  variants.find((variant) => variant.id === requestedId && variant.in_stock) ?? variants.find((variant) => variant.in_stock) ?? null;
