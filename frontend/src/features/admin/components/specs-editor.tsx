"use client";

import { Trash2 } from "lucide-react";

import { NumericInput } from "@/components/ui/numeric-input";
import { Select } from "@/components/ui/select";
import type { AttributeDef, AttributesDraft } from "@/features/admin/lib/use-attributes-draft";

const INPUT = "h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary";
const YES_NO = [{ value: "true", label: "بله" }, { value: "false", label: "خیر" }];

function SpecInput({ def, value, onChange }: { def: AttributeDef; value: string; onChange: (value: string) => void }) {
  if (def.kind === "choice" || def.kind === "boolean") {
    const options = def.kind === "boolean" ? YES_NO : def.options.map((option) => ({ value: String(option.id), label: option.value }));
    return <Select label={def.name} value={value} onChange={onChange} options={options} placeholder="انتخاب کنید" />;
  }
  if (def.kind === "number") return <NumericInput decimal stepper={false} aria-label={def.name} className={INPUT} value={value} onValueChange={onChange} />;
  return <input aria-label={def.name} className={INPUT} value={value} onChange={(event) => onChange(event.target.value)} />;
}

/** The product's specs table exactly as customers see it: one row per attribute, each removable, new ones added from the list.
 * The attributes made for the chosen category wait as empty rows; the ones left empty are not saved. */
export function SpecsEditor({ draft, category }: { draft: AttributesDraft; category: number }) {
  const { defs, specs, errors } = draft;
  if (defs === null) return <p className="text-sm text-fg-muted">در حال بارگذاری...</p>;
  const values = new Map(specs.map((spec) => [spec.attribute, spec.value]));
  const expected = draft.defsOf(category);
  // The category's attributes keep one order whether filled or not, so a row never moves while it is being typed in.
  const extra = specs.flatMap((spec) => defs.filter((def) => def.id === spec.attribute && !expected.includes(def)));
  const shown = [...extra, ...expected];
  const unused = defs.filter((def) => !shown.includes(def));
  return (
    <div className="flex flex-col gap-3">
      {shown.length === 0 && (
        <p className="text-sm text-fg-muted">{category ? "هنوز مشخصه‌ای ثبت نشده است. از فهرست پایین اضافه کنید." : "دسته‌بندی را انتخاب کنید تا ویژگی‌های همان دسته اینجا بیاید، یا از فهرست پایین اضافه کنید."}</p>
      )}
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border empty:hidden">
        {shown.map((def) => (
          <li key={def.id} className="grid grid-cols-[minmax(0,1fr)_2.75rem] items-center gap-x-2 gap-y-1 p-2 sm:grid-cols-[10rem_minmax(0,1fr)_2.75rem]">
            <span className="col-span-2 text-sm text-fg-muted sm:col-span-1">{def.name}{def.unit && ` (${def.unit})`}</span>
            <SpecInput def={def} value={values.get(def.id) ?? ""} onChange={(value) => draft.setValue(def.id, value)} />
            {values.has(def.id) && (
              <button type="button" aria-label={`حذف ردیف ${def.name}`} title="حذف ردیف" onClick={() => draft.remove(def.id)} className="transition-smooth grid size-11 place-items-center rounded-xl text-danger hover:bg-danger/10">
                <Trash2 aria-hidden className="size-4" />
              </button>
            )}
            {errors[def.id] && <span role="alert" className="col-span-full text-xs text-danger">{errors[def.id]}</span>}
          </li>
        ))}
      </ul>
      {unused.length > 0 && (
        <Select label="افزودن مشخصه" searchable value="" placeholder="+ افزودن ردیف مشخصه" onChange={(id) => id && draft.add(Number(id))} options={unused.map((def) => ({ value: String(def.id), label: def.unit ? `${def.name} (${def.unit})` : def.name }))} />
      )}
    </div>
  );
}
