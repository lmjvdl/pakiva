"use client";

import { useState, type ReactNode } from "react";

import { ColorDot } from "@/components/ui/color-dot";
import { Price } from "@/components/ui/price";
import { productItem } from "@/lib/analytics/items";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import { NotifyMe } from "@/features/alerts/components/notify-me";
import { AddToCart } from "@/features/cart/components/add-to-cart";
import type { ProductDetail } from "@/features/catalog/schemas";

const LOW_STOCK_HINT_AT = 5;

/** Color picker (when the product is sold in colors) plus the add-to-cart control for the chosen color. */
export function ProductPurchase({ product, children }: { product: ProductDetail; children?: ReactNode }) {
  const { variants } = product;
  const firstAvailable = variants.find((variant) => variant.in_stock) ?? null;
  const [selectedId, setSelectedId] = useState<number | null>(firstAvailable?.id ?? null);
  const selected = variants.find((variant) => variant.id === selectedId) ?? null;

  const price = selected
    ? <Price price={selected.price} finalPrice={selected.final_price} discountPercent={product.discount_percent} size="lg" />
    : <Price price={product.price} finalPrice={product.final_price} discountPercent={product.discount_percent} size="lg" />;

  if (variants.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        {price}
        {children}
        <AddToCart productId={product.id} variantId={null} inStock={product.in_stock} maxQuantity={product.stock} analyticsItem={productItem(product)} />
        <NotifyMe productId={product.id} inStock={product.in_stock} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {price}
      {children}
      <div role="radiogroup" aria-label={strings.selectColor} className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-sm">
          <span className="text-fg-muted">{strings.color}:</span>
          <span className="font-bold">{selected?.name ?? strings.chooseColorFirst}</span>
        </p>
        <ul className="flex flex-wrap gap-2">
          {variants.map((variant) => {
            const active = variant.id === selectedId;
            return (
              <li key={variant.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={!variant.in_stock}
                  onClick={() => setSelectedId(variant.id)}
                  className={cn(
                    "transition-smooth flex min-h-10 items-center gap-1.5 rounded-xl border px-2.5 text-xs",
                    active ? "border-primary bg-primary-soft font-bold ring-2 ring-primary" : "border-border bg-surface hover:border-primary",
                    !variant.in_stock && "cursor-not-allowed opacity-50",
                  )}
                >
                  <ColorDot hex={variant.hex_code} className="size-5" />
                  <span className={cn(!variant.in_stock && "line-through")}>{variant.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {selected && selected.stock > 0 && selected.stock <= LOW_STOCK_HINT_AT && (
          <p className="text-xs font-medium text-danger">{`تنها ${formatNumber(selected.stock)} عدد در انبار باقی مانده`}</p>
        )}
      </div>
      {selected ? (
        <AddToCart key={selected.id} productId={product.id} variantId={selected.id} inStock={selected.in_stock} maxQuantity={selected.stock} analyticsItem={productItem(product, { variant: selected.name })} />
      ) : (
        <AddToCart productId={product.id} variantId={null} inStock={false} maxQuantity={0} analyticsItem={productItem(product)} />
      )}
      <NotifyMe productId={product.id} inStock={product.in_stock} />
    </div>
  );
}
