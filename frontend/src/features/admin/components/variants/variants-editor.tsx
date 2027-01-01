"use client";

import { Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { VariantGroupCard } from "@/features/admin/components/variants/variant-group-card";
import { variantInput, type PaletteColor } from "@/features/admin/components/variants/variant-unit-row";
import type { Row } from "@/features/admin/lib/api";
import { adminListAll } from "@/features/admin/lib/api-all";
import { num, rows as rowsOf, str } from "@/features/admin/lib/row";
import type { VariantsDraft } from "@/features/admin/lib/use-variants-draft";
import { copyGroup, newGroup, totalStock, type VariantMode } from "@/features/admin/lib/variant-drafts";

const modes: { value: VariantMode; label: string; hint: string }[] = [
  { value: "color", label: "رنگ", hint: "مثلاً آبی، قرمز" },
  { value: "option", label: "تنوع", hint: "مدل، سایز، ظرفیت و ..." },
  { value: "both", label: "تنوع و رنگ", hint: "هر تنوع رنگ‌های خودش را دارد" },
];

function usePalette(): PaletteColor[] {
  const [palette, setPalette] = useState<PaletteColor[]>([]);
  useEffect(() => {
    let active = true;
    void adminListAll("catalog/colors/", { is_active: "true" }).then((colors) => {
      if (active && colors) setPalette(colors.map((c) => ({ id: num(c, "id"), name: str(c, "name"), hex: str(c, "hex_code") })));
    });
    return () => {
      active = false;
    };
  }, []);
  return palette;
}

function ModeButton({ label, hint, checked, onSelect }: { label: string; hint: string; checked: boolean; onSelect: () => void }) {
  return (
    <button
      type="button" role="radio" aria-checked={checked} onClick={onSelect}
      className={cn("transition-smooth rounded-xl border p-2.5 text-center text-sm", checked ? "border-primary bg-primary-soft font-bold text-primary-ink" : "border-border hover:bg-surface-sunken")}
    >
      {label}
      <span className="block text-xs font-normal text-fg-muted">{hint}</span>
    </button>
  );
}

/** Divide a product's stock by color, by variety (size, capacity, ...), or by the colors of each variety. */
export function VariantsEditor({ row, draft }: { row: Row; draft: VariantsDraft }) {
  const palette = usePalette();
  const { groups, mode, title, errors, problem } = draft;
  const current = num(row, "stock");
  const saved = rowsOf(row, "variants").length > 0;
  const total = totalStock(groups);
  const order = groups.flatMap((group) => group.units.map((unit) => unit.key));
  const update = draft.setGroups;
  const choose = (next: VariantMode) => draft.setMode(next, (id) => palette.find((color) => color.id === id)?.name ?? "");

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="موجودی بر اساس" className={cn("grid gap-2", saved ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4")}>
        {!saved && <ModeButton label="بدون تنوع" hint="یک موجودی برای کل محصول" checked={mode === null} onSelect={draft.clear} />}
        {modes.map((item) => (
          <ModeButton key={item.value} label={item.label} hint={item.hint} checked={mode === item.value} onSelect={() => choose(item.value)} />
        ))}
      </div>
      {mode === null && <p className="text-xs text-fg-muted">اگر این محصول چند مدل، سایز یا رنگ دارد، مشخص کنید موجودی آن بر چه اساسی جدا شود. در غیر این صورت این بخش را خالی بگذارید.</p>}
      {mode !== null && mode !== "color" && (
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span>این تنوع چیست؟</span>
          <input value={title} maxLength={40} onChange={(event) => draft.setTitle(event.target.value)} placeholder="مثلاً: مدل، سایز، ظرفیت" className={`${variantInput} min-w-44 flex-1 sm:max-w-64`} />
          <span className="w-full text-xs text-fg-muted">همین عنوان بالای گزینه‌ها به مشتری نشان داده می‌شود.</span>
        </label>
      )}
      {mode !== null && groups.map((group) => (
        <VariantGroupCard
          key={group.key} group={group} mode={mode} palette={palette} basePrice={num(row, "price")} baseCost={num(row, "cost_price")}
          errorOf={(unit) => errors.items[order.indexOf(unit.key)]}
          onChange={(next) => update(groups.map((item) => (item.key === group.key ? next : item)))}
          onCopy={() => update(groups.flatMap((item) => (item.key === group.key ? [item, copyGroup(item)] : [item])))}
          onRemove={() => update(groups.filter((item) => item.key !== group.key))}
        />
      ))}
      {errors.general && <p role="alert" className="text-xs text-danger">{errors.general}</p>}
      {mode !== null && (
        <div className="flex flex-wrap items-center gap-3">
          {(mode !== "color" || groups.length === 0) && <Button variant="soft" onClick={() => update([...groups, newGroup()])}><Plus className="size-4" />{mode === "color" ? "افزودن رنگ" : "افزودن تنوع"}</Button>}
          <span className="text-sm text-fg-muted">مجموع موجودی: <b className="text-fg">{formatNumber(total)}</b></span>
          {saved && total !== current && <span className="text-xs text-fg-muted">(موجودی ثبت‌شده‌ی فعلی: {formatNumber(current)})</span>}
        </div>
      )}
      {problem && <p role="status" className="text-xs text-danger">{problem}</p>}
    </div>
  );
}
