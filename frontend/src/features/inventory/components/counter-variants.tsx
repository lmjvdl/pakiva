"use client";

import { useState } from "react";

import { ColorDot } from "@/components/ui/color-dot";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import type { Row } from "@/features/admin/lib/api";
import { num, rows, str } from "@/features/admin/lib/row";
import { CounterUnitRow } from "@/features/inventory/components/counter-unit-row";
import { counterOptions, likelyOption } from "@/features/inventory/lib/counter-options";

interface CounterVariantsProps {
  product: Row;
  query: string;
  onSell: (variant: Row, quantity: number, unitPrice: number | null, serial?: string) => Promise<boolean>;
}

/** Units of a divided product at the counter: first tap the variety (when it has several colors), then sell a color of it. */
export function CounterVariants({ product, query, onSell }: CounterVariantsProps) {
  const [chosen, setChosen] = useState<string | null>(null);
  const variants = rows(product, "variants");
  const options = counterOptions(variants);
  const option = chosen !== null && options.some((item) => item.name === chosen) ? chosen : likelyOption(options, query);
  const visible = options.length > 0 ? variants.filter((variant) => str(variant, "option_name") === option) : variants;
  return (
    <>
      {options.length > 0 && (
        <li>
          <p className="mb-2 text-sm text-fg-muted">{str(product, "option_title") || "تنوع"}:</p>
          <div role="radiogroup" aria-label={str(product, "option_title") || "تنوع"} className="flex flex-wrap gap-2">
            {options.map((item) => (
              <button
                key={item.name} type="button" role="radio" aria-checked={item.name === option} onClick={() => setChosen(item.name)}
                className={cn("transition-smooth min-h-11 rounded-xl border px-3 text-sm", item.name === option ? "border-primary bg-primary-soft font-bold text-primary-ink" : "border-border hover:bg-surface-sunken", item.stock === 0 && "opacity-50")}
              >
                {item.name} <span className="text-xs text-fg-muted">({formatNumber(item.stock)})</span>
              </button>
            ))}
          </div>
        </li>
      )}
      {visible.map((variant) => (
        <CounterUnitRow
          key={str(variant, "id")} stock={num(variant, "stock")} price={num(variant, "final_price") || num(product, "final_price")} tracked={product.tracks_serials === true}
          onSell={(quantity, unitPrice, serial) => onSell(variant, quantity, unitPrice, serial)}
          label={<><ColorDot hex={str(variant, "color_hex")} className="size-6" />{options.length > 0 ? str(variant, "color_name") : str(variant, "variant_label")}</>}
        />
      ))}
    </>
  );
}
