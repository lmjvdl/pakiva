"use client";

import { useState, type ReactNode } from "react";

import { ColorDot } from "@/components/ui/color-dot";
import { Price } from "@/components/ui/price";
import { productItem } from "@/lib/analytics/items";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import { variantLabel } from "@/lib/variant-label";
import { NotifyMe } from "@/features/alerts/components/notify-me";
import { AddToCart } from "@/features/cart/components/add-to-cart";
import { InstallmentNote } from "@/features/catalog/components/installment-note";
import { ChoiceChips } from "@/features/catalog/components/choice-chips";
import { initialVariant, optionNames, variantInOption } from "@/features/catalog/lib/variant-choice";
import type { ProductDetail } from "@/features/catalog/schemas";

const LOW_STOCK_HINT_AT = 5;

/** Variety and color pickers (for products that have them) plus the add-to-cart control for the chosen unit. */
export function ProductPurchase({ product, requestedVariantId, children }: { product: ProductDetail; requestedVariantId?: number; children?: ReactNode }) {
  const { variants } = product;
  const [selectedId, setSelectedId] = useState<number | null>(() => initialVariant(variants, requestedVariantId)?.id ?? null);
  const selected = variants.find((variant) => variant.id === selectedId) ?? null;

  const options = optionNames(variants);
  const option = selected?.option_name ?? null;
  const colored = variants.filter((variant) => variant.name && (options.length === 0 || variant.option_name === (option ?? options[0])));
  const priced = selected ?? product;

  return (
    <div className="flex flex-col gap-3">
      <Price price={priced.price} finalPrice={priced.final_price} discountPercent={product.discount_percent} size="lg" />
      {priced.in_stock && <InstallmentNote offers={priced.installments} />}
      {children}
      {options.length > 0 && (
        <ChoiceChips
          title={product.option_title || strings.variety} placeholder={strings.chooseFirst} value={option}
          choices={options.map((name) => ({ value: name, label: name, available: variants.some((variant) => variant.option_name === name && variant.in_stock) }))}
          onChange={(name) => setSelectedId(variantInOption(variants, name, selected?.name ?? "")?.id ?? null)}
        />
      )}
      {colored.length > 0 && (
        <ChoiceChips
          title={strings.color} placeholder={strings.chooseFirst} value={selected ? String(selected.id) : null}
          choices={colored.map((variant) => ({ value: String(variant.id), label: variant.name, available: variant.in_stock, icon: <ColorDot hex={variant.hex_code} className="size-5" /> }))}
          onChange={(id) => setSelectedId(Number(id))}
        />
      )}
      {selected && selected.stock > 0 && selected.stock <= LOW_STOCK_HINT_AT && (
        <p className="text-xs font-medium text-danger">{`تنها ${formatNumber(selected.stock)} عدد در انبار باقی مانده`}</p>
      )}
      {variants.length === 0 ? (
        <AddToCart productId={product.id} variantId={null} inStock={product.in_stock} maxQuantity={product.stock} analyticsItem={productItem(product)} />
      ) : (
        <AddToCart
          key={selected?.id ?? 0} productId={product.id} variantId={selected?.id ?? null} inStock={selected?.in_stock ?? false} maxQuantity={selected?.stock ?? 0}
          analyticsItem={productItem(product, selected ? { variant: variantLabel(selected.option_name, selected.name) } : undefined)}
        />
      )}
      <NotifyMe productId={product.id} inStock={product.in_stock} />
    </div>
  );
}
