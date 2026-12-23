"use client";

import { Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { VariantGroupCard } from "@/features/admin/components/variants/variant-group-card";
import { variantInput, type PaletteColor } from "@/features/admin/components/variants/variant-unit-row";
import { adminList, adminSubmit, withQuery, type Row } from "@/features/admin/lib/api";
import { num, str } from "@/features/admin/lib/row";
import { listErrors, type ListErrors } from "@/features/admin/lib/server-errors";
import { changeMode, copyGroup, draftProblem, groupsFrom, modeOf, newGroup, totalStock, variantsPayload, type GroupDraft, type VariantMode } from "@/features/admin/lib/variant-drafts";

const modes: { value: VariantMode; label: string; hint: string }[] = [
  { value: "color", label: "رنگ", hint: "مثلاً آبی، قرمز" },
  { value: "option", label: "تنوع", hint: "مدل، سایز، ظرفیت و ..." },
  { value: "both", label: "تنوع و رنگ", hint: "هر تنوع رنگ‌های خودش را دارد" },
];

function usePalette(): PaletteColor[] {
  const [palette, setPalette] = useState<PaletteColor[]>([]);
  useEffect(() => {
    let active = true;
    void adminList(withQuery("catalog/colors/", { page_size: "100", is_active: "true" })).then((r) => {
      if (active && r.ok) setPalette(r.data.results.map((c) => ({ id: num(c, "id"), name: str(c, "name"), hex: str(c, "hex_code") })));
    });
    return () => {
      active = false;
    };
  }, []);
  return palette;
}

/** Divide a product's stock by color, by variety (size, capacity, ...), or by the colors of each variety. */
export function VariantsEditor({ productId, row, onSaved }: { productId: string; row: Row; onSaved: () => void }) {
  const palette = usePalette();
  const [groups, setGroups] = useState<GroupDraft[]>(() => groupsFrom(row));
  const [mode, setMode] = useState<VariantMode | null>(() => modeOf(groups));
  const [title, setTitle] = useState(str(row, "option_title"));
  const [errors, setErrors] = useState<ListErrors>({ items: [] });
  const [busy, setBusy] = useState(false);

  const current = num(row, "stock");
  const total = totalStock(groups);
  const order = groups.flatMap((group) => group.units.map((unit) => unit.key));
  const problem = mode && draftProblem(groups, mode);
  const update = (next: GroupDraft[]) => {
    setGroups(next);
    setErrors({ items: [] });
  };
  const choose = (next: VariantMode) => {
    update(changeMode(groups, mode, next, (id) => palette.find((color) => color.id === id)?.name ?? ""));
    setMode(next);
  };

  const save = async () => {
    if (!mode) return;
    setBusy(true);
    const result = await adminSubmit("PATCH", `catalog/products/${productId}/`, { option_title: mode === "color" ? "" : title.trim(), variants: variantsPayload(groups, mode) });
    setBusy(false);
    if (result.ok) onSaved();
    else setErrors(listErrors(result.errors, "variants"));
  };

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="موجودی بر اساس" className="grid grid-cols-3 gap-2">
        {modes.map((item) => (
          <button
            key={item.value} type="button" role="radio" aria-checked={mode === item.value} onClick={() => choose(item.value)}
            className={cn("transition-smooth rounded-xl border p-2.5 text-center text-sm", mode === item.value ? "border-primary bg-primary-soft font-bold text-primary-ink" : "border-border hover:bg-surface-sunken")}
          >
            {item.label}
            <span className="block text-xs font-normal text-fg-muted">{item.hint}</span>
          </button>
        ))}
      </div>
      {mode === null && <p className="text-xs text-fg-muted">اگر این محصول چند مدل، سایز یا رنگ دارد، مشخص کنید موجودی آن بر چه اساسی جدا شود. در غیر این صورت این بخش را خالی بگذارید.</p>}
      {mode !== null && mode !== "color" && (
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span>این تنوع چیست؟</span>
          <input value={title} maxLength={40} onChange={(event) => setTitle(event.target.value)} placeholder="مثلاً: مدل، سایز، ظرفیت" className={`${variantInput} min-w-44 flex-1 sm:max-w-64`} />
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
          {total !== current && <span className="text-xs text-fg-muted">(موجودی ثبت‌شده‌ی فعلی: {formatNumber(current)})</span>}
        </div>
      )}
      {mode !== null && (
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={busy || problem !== null} onClick={save}>ذخیره‌ی تنوع و موجودی</Button>
          {problem && <span className="text-xs text-fg-muted">{problem}</span>}
        </div>
      )}
    </div>
  );
}
