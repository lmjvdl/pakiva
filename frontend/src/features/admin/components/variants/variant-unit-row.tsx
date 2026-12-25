import { Trash2 } from "lucide-react";

import { ColorDot } from "@/components/ui/color-dot";
import { NumericInput } from "@/components/ui/numeric-input";
import { PriceInput } from "@/components/ui/price-input";
import { Select } from "@/components/ui/select";
import { formatToman } from "@/lib/format";
import { useCan } from "@/features/admin/lib/access-context";
import { PERMISSIONS } from "@/features/admin/lib/permissions";
import { noDelta, type DeltaDraft, type UnitDraft } from "@/features/admin/lib/variant-drafts";

export interface PaletteColor {
  id: number;
  name: string;
  hex: string;
}

export const variantInput = "h-10 rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary";
const linkButton = "rounded-lg px-2 py-1 text-xs text-primary-ink hover:bg-surface-sunken";

interface DeltaFieldsProps {
  /** Noun of the amount, e.g. "قیمت" or "بهای خرید". */
  noun: string;
  base: number;
  delta: DeltaDraft;
  onChange: (next: DeltaDraft) => void;
}

/** Optional amount of one unit: "more / less than the product by X", with the resulting amount shown. */
function DeltaFields({ noun, base, delta, onChange }: DeltaFieldsProps) {
  const result = Math.max(0, base + delta.sign * (Number(delta.amount) || 0));
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-surface-sunken p-2 text-sm">
      <span className="text-fg-muted">{noun} این مورد از {noun} محصول</span>
      <Select label="جهت تفاوت" className="min-w-28" value={String(delta.sign)} onChange={(next) => onChange({ ...delta, sign: next === "-1" ? -1 : 1 })} options={[{ value: "1", label: "بیشتر" }, { value: "-1", label: "کمتر" }]} />
      <PriceInput aria-label={`مبلغ تفاوت ${noun} (تومان)`} placeholder="مبلغ (تومان)" className={`${variantInput} w-40`} value={delta.amount} onValueChange={(amount) => onChange({ ...delta, amount })} />
      <span className="text-fg-muted">{noun} نهایی: <b className="text-fg">{formatToman(result)}</b></span>
      <button type="button" onClick={() => onChange(noDelta)} className="rounded-lg px-2 py-1 text-xs text-danger hover:bg-surface-raised">{`برگشت به ${noun} محصول`}</button>
    </div>
  );
}

interface VariantUnitRowProps {
  unit: UnitDraft;
  /** Name used in the labels of the inputs, e.g. the variety this row belongs to. */
  name: string;
  /** Selectable colors, or null when this product has no colors. */
  colors: PaletteColor[] | null;
  basePrice: number;
  baseCost: number;
  error?: string;
  onChange: (patch: Partial<UnitDraft>) => void;
  /** Omitted when the row is removed together with its variety. */
  onRemove?: () => void;
}

/** Stock of one sellable unit, its color when there is one, and optional own prices. */
export function VariantUnitRow({ unit, name, colors, basePrice, baseCost, error, onChange, onRemove }: VariantUnitRowProps) {
  const showsCost = useCan()(PERMISSIONS.costView);
  const color = colors?.find((item) => item.id === unit.color);
  const label = [name, color?.name].filter(Boolean).join(" · ");
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        {colors && (
          <Select
            label="رنگ" className="min-w-0 flex-1" placeholder="انتخاب رنگ" searchable value={unit.color === null ? "" : String(unit.color)} onChange={(next) => onChange({ color: next ? Number(next) : null })}
            options={colors.map((item) => ({ value: String(item.id), label: item.name, icon: <ColorDot hex={item.hex} className="size-4" /> }))}
          />
        )}
        <span className="flex shrink-0 items-center gap-1.5 text-xs text-fg-muted">
          موجودی
          <NumericInput aria-label={`موجودی ${label}`} className={`${variantInput} w-20 text-fg`} value={unit.stock} onValueChange={(stock) => onChange({ stock })} />
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {!unit.price.open && <button type="button" onClick={() => onChange({ price: { ...noDelta, open: true } })} className={linkButton}>قیمت متفاوت</button>}
        {showsCost && !unit.cost.open && <button type="button" onClick={() => onChange({ cost: { ...noDelta, open: true } })} className={linkButton}>بهای خرید متفاوت</button>}
        {onRemove && <button type="button" aria-label={`حذف ${label || "ردیف"}`} onClick={onRemove} className="ms-auto rounded-lg p-2 text-danger"><Trash2 className="size-4" /></button>}
      </div>
      {unit.price.open && <DeltaFields noun="قیمت" base={basePrice} delta={unit.price} onChange={(price) => onChange({ price })} />}
      {showsCost && unit.cost.open && <DeltaFields noun="بهای خرید" base={baseCost} delta={unit.cost} onChange={(cost) => onChange({ cost })} />}
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}
