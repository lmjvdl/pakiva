"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";

import { ColorDot } from "@/components/ui/color-dot";
import { MediaImage } from "@/components/ui/media-image";
import { Price } from "@/components/ui/price";
import { formatNumber, formatToman } from "@/lib/format";
import { strings } from "@/lib/strings";
import { variantLabel } from "@/lib/variant-label";
import { useCart } from "@/features/cart/components/cart-provider";
import type { CartLine } from "@/features/cart/schemas";

/** One cart line with stepper, insurance and price. */
export function CartLineRow({ line }: { line: CartLine }) {
  const { setQuantity } = useCart();
  const product = line.product;
  if (!product) return null;
  const quantity = line.quantity ?? 1;
  return (
    <li className="flex gap-3 rounded-card border border-border bg-surface-raised p-3">
      <Link href={`/product/${product.slug}`} className="relative size-24 shrink-0 overflow-hidden rounded-xl">
        <MediaImage src={product.cover} alt={product.title} sizes="96px" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Link href={`/product/${product.slug}`} className="line-clamp-2 text-sm font-medium">{product.title}</Link>
        {line.variant && (
          <p className="flex items-center gap-1.5 text-xs text-fg-muted">
            <ColorDot hex={line.variant.hex_code} />
            {variantLabel(line.variant.option_name, line.variant.name)}
          </p>
        )}
        {!line.available && <p className="text-xs font-medium text-danger">{strings.outOfStock}</p>}
        {(line.insurance_cost ?? 0) > 0 && (
          <p className="text-xs text-fg-muted">{strings.insurance}: {formatToman(line.insurance_cost ?? 0)}</p>
        )}
        <div className="mt-auto flex items-end justify-between">
          <div className="flex items-center gap-1 rounded-xl border border-border">
            <button type="button" aria-label="+" disabled={quantity >= (line.max_quantity ?? quantity)} onClick={() => setQuantity(line.product_id, line.variant_id, quantity + 1)} className="p-2 text-primary-ink disabled:opacity-40"><Plus className="size-4" /></button>
            <span className="w-6 text-center text-sm font-bold">{formatNumber(quantity)}</span>
            <button type="button" aria-label="-" onClick={() => setQuantity(line.product_id, line.variant_id, quantity - 1)} className="p-2 text-primary-ink">
              {quantity === 1 ? <Trash2 className="size-4 text-danger" /> : <Minus className="size-4" />}
            </button>
          </div>
          <Price price={line.unit_original_price ?? product.price} finalPrice={line.unit_price ?? product.final_price} discountPercent={product.discount_percent} />
        </div>
      </div>
    </li>
  );
}
