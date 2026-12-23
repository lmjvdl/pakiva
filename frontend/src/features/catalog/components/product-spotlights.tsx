import Link from "next/link";

import { MediaImage } from "@/components/ui/media-image";
import { Price } from "@/components/ui/price";
import { DiscountTimer } from "@/features/catalog/components/discount-timer";
import type { ProductListItem } from "@/features/catalog/schemas";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";

const MAX_SPOTLIGHTS = 3;
const COLUMNS = ["", "", "md:grid-cols-2", "md:grid-cols-2 lg:grid-cols-3"] as const;

/** Too few products to fill a row of cards on a desktop screen. */
export const isShortRow = (products: readonly ProductListItem[]) => products.length <= MAX_SPOTLIGHTS;

/** One to three products as wide cards that share the full row, so a short list never leaves half of the screen empty. */
export function ProductSpotlights({ products }: { products: ProductListItem[] }) {
  return (
    <ul className={cn("grid gap-3", COLUMNS[products.length])}>
      {products.map((product) => (
        <li key={product.id} className="transition-smooth group relative flex items-center gap-4 rounded-card border border-border bg-surface-raised p-3 text-fg hover:-translate-y-0.5 hover:shadow-card">
          <span className="relative size-28 shrink-0 overflow-hidden rounded-xl lg:size-36">
            <MediaImage src={product.cover} alt={product.title} sizes="144px" fit="contain" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
            {product.brand && <span className="text-xs text-fg-muted">{product.brand.name}</span>}
            <h3 className="line-clamp-2 text-sm leading-6 font-bold">
              <Link href={`/product/${product.slug}`} className="transition-smooth after:absolute after:inset-0 group-hover:text-primary-ink">{product.title}</Link>
            </h3>
            {product.in_stock ? (
              <Price price={product.min_price} finalPrice={product.min_final_price} discountPercent={product.discount_percent} from={product.price_varies} />
            ) : (
              <span className="text-sm font-medium text-fg-muted">{strings.outOfStock}</span>
            )}
            {product.discount_ends_at && <DiscountTimer endsAt={product.discount_ends_at} />}
          </span>
        </li>
      ))}
    </ul>
  );
}
