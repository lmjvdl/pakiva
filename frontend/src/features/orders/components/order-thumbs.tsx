import { MediaImage } from "@/components/ui/media-image";
import type { Order } from "@/features/orders/schemas";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

interface OrderThumbsProps {
  items: Order["items"];
  max?: number;
  size?: "md" | "lg";
}

/** Row of product photos of an order; the rest collapse into a "+N" tile. */
export function OrderThumbs({ items, max = 4, size = "md" }: OrderThumbsProps) {
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  const tile = cn("relative shrink-0 overflow-hidden rounded-xl border border-border bg-surface-sunken", size === "lg" ? "size-20" : "size-16");
  return (
    <ul className="flex gap-2" aria-label="کالاهای سفارش">
      {shown.map((item) => (
        <li key={item.id} className={tile} title={item.title}>
          <MediaImage src={item.image} alt={item.title} sizes={size === "lg" ? "80px" : "64px"} />
          {item.quantity > 1 && (
            <span className="absolute bottom-0.5 start-0.5 rounded-md bg-scrim px-1.5 text-[0.65rem] font-bold text-on-scrim">×{formatNumber(item.quantity)}</span>
          )}
        </li>
      ))}
      {rest > 0 && (
        <li className={cn(tile, "grid place-items-center text-sm font-bold text-fg-muted")} aria-label={`${formatNumber(rest)} کالای دیگر`}>
          +{formatNumber(rest)}
        </li>
      )}
    </ul>
  );
}
