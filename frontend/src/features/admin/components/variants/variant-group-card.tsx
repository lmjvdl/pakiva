import { Copy, Plus, Trash2 } from "lucide-react";

import { VariantUnitRow, variantInput, type PaletteColor } from "@/features/admin/components/variants/variant-unit-row";
import { newUnit, type GroupDraft, type UnitDraft, type VariantMode } from "@/features/admin/lib/variant-drafts";

const smallButton = "inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-primary-ink hover:bg-surface-raised";

interface VariantGroupCardProps {
  group: GroupDraft;
  mode: VariantMode;
  palette: PaletteColor[];
  basePrice: number;
  baseCost: number;
  errorOf: (unit: UnitDraft) => string | undefined;
  onChange: (group: GroupDraft) => void;
  onCopy: () => void;
  onRemove: () => void;
}

/** One variety: its name and its stock, either as a single number or per color. Color-only products show just the colors. */
export function VariantGroupCard({ group, mode, palette, basePrice, baseCost, errorOf, onChange, onCopy, onRemove }: VariantGroupCardProps) {
  const used = new Set(group.units.map((unit) => unit.color));
  const nextColor = palette.find((color) => !used.has(color.id));
  const setUnit = (key: string, patch: Partial<UnitDraft>) => onChange({ ...group, units: group.units.map((unit) => (unit.key === key ? { ...unit, ...patch } : unit)) });
  const removeUnit = (key: string) => (group.units.length === 1 ? onRemove() : onChange({ ...group, units: group.units.filter((unit) => unit.key !== key) }));
  const named = mode !== "color";
  return (
    <div className={named ? "flex flex-col gap-3 rounded-2xl bg-surface-sunken p-3" : "flex flex-col gap-3"}>
      {named && (
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="نام تنوع" placeholder="نام تنوع" maxLength={60} value={group.name} onChange={(event) => onChange({ ...group, name: event.target.value })} className={`${variantInput} min-w-40 flex-1 font-bold`} />
          {mode === "both" && <button type="button" onClick={onCopy} className={smallButton}><Copy className="size-4" />کپی با همین رنگ‌ها</button>}
          <button type="button" aria-label={`حذف تنوع ${group.name}`} onClick={onRemove} className="rounded-lg p-2 text-danger"><Trash2 className="size-4" /></button>
        </div>
      )}
      {group.units.map((unit) => (
        <VariantUnitRow
          key={unit.key} unit={unit} name={group.name} basePrice={basePrice} baseCost={baseCost} error={errorOf(unit)}
          colors={mode === "option" ? null : palette.filter((color) => color.id === unit.color || !used.has(color.id))}
          onChange={(patch) => setUnit(unit.key, patch)} onRemove={mode === "option" ? undefined : () => removeUnit(unit.key)}
        />
      ))}
      {mode !== "option" && (
        <div><button type="button" disabled={!nextColor} onClick={() => onChange({ ...group, units: [...group.units, newUnit()] })} className={`${smallButton} disabled:opacity-50`}><Plus className="size-4" />افزودن رنگ</button></div>
      )}
    </div>
  );
}
