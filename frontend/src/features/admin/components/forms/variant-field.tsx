"use client";

import { useEffect, useState } from "react";
import { Controller, useWatch, type Control } from "react-hook-form";

import { Select } from "@/components/ui/select";
import { adminGet, type Row } from "@/features/admin/lib/api";
import type { FieldDef, FormValues } from "@/features/admin/lib/fields";
import { rows } from "@/features/admin/lib/row";
import { VARIANT_FIELD, variantOptions } from "@/features/inventory/lib/variant-options";

/** Picks the variety/color of the product chosen in another field; renders nothing while that product has none. */
export function VariantField({ field, control }: { field: FieldDef; control: Control<FormValues> }) {
  const product = String(useWatch({ control, name: field.variantOf ?? "" }) ?? "");
  const [loaded, setLoaded] = useState<{ product: string; variants: Row[] }>({ product: "", variants: [] });
  useEffect(() => {
    if (!product) return;
    let active = true;
    void adminGet(`catalog/products/${product}/`).then((r) => active && setLoaded({ product, variants: r.ok ? rows(r.data, "variants") : [] }));
    return () => {
      active = false;
    };
  }, [product]);
  const variants = loaded.product === product ? loaded.variants : [];
  if (variants.length === 0) return null;
  const options = variantOptions(variants);
  return (
    <div>
      <label htmlFor={`f-${field.name}`} className="mb-1 block text-xs font-medium text-fg-muted">{VARIANT_FIELD} *</label>
      <Controller
        control={control} name={field.name}
        render={({ field: { value, onChange } }) => (
          <Select id={`f-${field.name}`} label={VARIANT_FIELD} placeholder="انتخاب کنید" value={options.some((option) => option.value === value) ? String(value) : ""} onChange={onChange} options={options} />
        )}
      />
    </div>
  );
}
