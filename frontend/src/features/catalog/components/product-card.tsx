import Link from "next/link";

import { DiscountTimer } from "@/features/catalog/components/discount-timer";
import { ColorDot } from "@/components/ui/color-dot";
import { MediaImage } from "@/components/ui/media-image";
import { CardAddButton } from "@/features/cart/components/card-add-button";
import { Price } from "@/components/ui/price";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import { InstallmentLine } from "@/features/catalog/components/installment-note";
import type { ProductListItem } from "@/features/catalog/schemas";

const MAX_SWATCHES = 4;

interface ProductCardProps {
  product: ProductListItem;
  priority?: boolean;
  className?: string;
}

/** Storefront product card: image, brand, title, original/discounted price. */
export function ProductCard({ product, priority, className }: ProductCardProps) {
  const productHref = `/product/${product.slug}`;
  return (
    <div
      className={cn(
        "transition-smooth group relative flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface-raised",
        "hover:-translate-y-1 hover:shadow-card",
        className,
      )}
    >
      <div className="relative aspect-square overflow-hidden">
        <MediaImage
          src={product.cover}
          alt={product.title}
          sizes="(min-width: 1024px) 220px, 45vw"
          priority={priority}
          className="transition-smooth group-hover:scale-105"
        />
        {product.discount_ends_at && <DiscountTimer endsAt={product.discount_ends_at} className="absolute start-2 top-2 z-10" />}
        {product.in_stock && (
          <CardAddButton
            productId={product.id}
            productHref={productHref}
            needsChoice={product.has_variants || product.colors.length > 0}
            className="absolute bottom-2 end-2 z-10"
          />
        )}
        {!product.in_stock && (
          <span className="absolute inset-x-0 bottom-0 bg-scrim py-1 text-center text-xs text-surface">{strings.outOfStock}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        {product.brand && <span className="text-xs text-fg-muted">{product.brand.name}</span>}
        <h3 className="line-clamp-2 min-h-10 text-sm leading-5 font-medium">
          <Link href={productHref} className="after:absolute after:inset-0">
            {product.title}
          </Link>
        </h3>
        {(product.options.length > 1 || product.colors.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
        {product.options.length > 1 && <span className="text-xs text-fg-muted">{formatNumber(product.options.length)} {product.option_title || strings.variety}</span>}
        {product.colors.length > 0 && (
          <ul className="flex items-center gap-1" aria-label={strings.color}>
            {product.colors.slice(0, MAX_SWATCHES).map((color) => (
              <li key={color.name} title={color.name}>
                <ColorDot hex={color.hex_code} />
              </li>
            ))}
            {product.colors.length > MAX_SWATCHES && <li className="text-xs text-fg-muted">{`+${formatNumber(product.colors.length - MAX_SWATCHES)}`}</li>}
          </ul>
        )}
        </div>
        )}
        <div className="mt-auto">
          <Price price={product.min_price} finalPrice={product.min_final_price} discountPercent={product.discount_percent} from={product.price_varies} />
          {product.in_stock && <InstallmentLine offers={product.installments} />}
        </div>
      </div>
    </div>
  );
}
