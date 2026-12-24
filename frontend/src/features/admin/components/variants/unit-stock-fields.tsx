import { NumericInput } from "@/components/ui/numeric-input";
import { variantInput } from "@/features/admin/components/variants/variant-unit-row";
import type { Row } from "@/features/admin/lib/api";
import { num, rows as rowsOf, str } from "@/features/admin/lib/row";
import type { VariantsDraft } from "@/features/admin/lib/use-variants-draft";
import { totalStock, type UnitDraft } from "@/features/admin/lib/variant-drafts";
import { formatNumber } from "@/lib/format";

const NEW_UNIT = "ردیف تازه";

/** Stock of every variety and color beside the price, where a plain product has its single stock field; edits the same draft as the varieties section. */
export function UnitStockFields({ row, draft }: { row: Row; draft: VariantsDraft }) {
  const labels = new Map(rowsOf(row, "variants").map((variant) => [num(variant, "id"), str(variant, "variant_label")]));
  const setStock = (key: string, stock: string) =>
    draft.setGroups(draft.groups.map((group) => ({ ...group, units: group.units.map((unit) => (unit.key === key ? { ...unit, stock } : unit)) })));
  const labelOf = (unit: UnitDraft, name: string) => (unit.id === null ? undefined : labels.get(unit.id)) || name || NEW_UNIT;
  return (
    <fieldset className="rounded-xl border border-border p-3">
      <legend className="px-1 text-xs font-medium text-fg-muted">موجودی (جمع: {formatNumber(totalStock(draft.groups))})</legend>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {draft.groups.flatMap((group) => group.units.map((unit) => {
          const label = labelOf(unit, group.name);
          return (
            <label key={unit.key} className="flex items-center justify-between gap-2 text-sm">
              <span className="min-w-0 truncate" title={label}>{label}</span>
              <NumericInput aria-label={`تعداد ${label}`} className={`${variantInput} w-24`} value={unit.stock} onValueChange={(stock) => setStock(unit.key, stock)} />
            </label>
          );
        }))}
      </div>
    </fieldset>
  );
}
