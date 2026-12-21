import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

interface PriceProps {
  price: number;
  finalPrice: number;
  discountPercent: number;
  size?: "sm" | "lg";
  /** Prefix the price with "از" when it is the lowest of several. */
  from?: boolean;
}

/** Shows the original price struck through with a discount badge when discounted. */
export function Price({ price, finalPrice, discountPercent, size = "sm", from = false }: PriceProps) {
  const discounted = discountPercent > 0;
  return (
    <div className="flex flex-col gap-0.5">
      {discounted && (
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-primary-fg">
            {formatNumber(discountPercent)}٪
          </span>
          <span className="text-xs text-fg-muted line-through">{formatNumber(price)}</span>
        </div>
      )}
      <div className={cn("flex items-baseline gap-1 font-bold", size === "lg" ? "text-2xl" : "text-base")}>
        {from && <span className="text-xs font-normal text-fg-muted">از</span>}
        <span>{formatNumber(finalPrice)}</span>
        <span className="text-xs font-normal text-fg-muted">تومان</span>
      </div>
    </div>
  );
}
