"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { NumericInput } from "@/components/ui/numeric-input";
import { Select } from "@/components/ui/select";
import { formatNumber } from "@/lib/format";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { Modal } from "@/features/admin/components/ui/modal";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { num, rows, str } from "@/features/admin/lib/row";
import { adjustKinds, defaultAdjustKind, type Direction } from "@/features/inventory/lib/labels";
import { adjustSchema, signedDelta, type AdjustValues } from "@/features/inventory/lib/schemas";
import { serverErrorText } from "@/features/inventory/lib/server-message";
import { VARIANT_FIELD, variantOptions } from "@/features/inventory/lib/variant-options";

const inputClass = "w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary";

interface AdjustStockModalProps {
  product: Row;
  onClose: () => void;
  onSaved: () => void;
}

/** Add or remove units of one product (or one of its units) with a recorded reason. */
export function AdjustStockModal({ product, onClose, onSaved }: AdjustStockModalProps) {
  const variants = rows(product, "variants");
  const { register, control, handleSubmit, setError, setValue, formState } = useForm<AdjustValues>({
    resolver: zodResolver(adjustSchema),
    defaultValues: { variant: variants.length === 1 ? str(variants[0] ?? {}, "id") : "", kind: "adjustment", direction: "in", quantity: "", note: "" },
  });
  const [kindValue, chosenDirection, variantId, quantity] = useWatch({ control, name: ["kind", "direction", "variant", "quantity"] });
  const kind = adjustKinds.find((item) => item.value === kindValue) ?? defaultAdjustKind;
  const direction: Direction = kind.direction ?? chosenDirection;
  const variant = variants.find((item) => str(item, "id") === variantId);
  const current = variant ? num(variant, "stock") : num(product, "stock");

  const onSubmit = handleSubmit(async (values) => {
    if (variants.length > 0 && !values.variant) {
      setError("variant", { type: "required", message: "تنوع یا رنگ کالا را انتخاب کنید." });
      return;
    }
    const result = await adminAction("POST", "inventory/stock/adjust/", {
      product: Number(str(product, "id")),
      variant: values.variant ? Number(values.variant) : null,
      kind: values.kind,
      delta: signedDelta(direction, values.quantity),
      note: values.note,
    });
    if (result.ok) {
      onSaved();
      return;
    }
    setError("root.server", { type: "server", message: serverErrorText(result.errors) });
  });

  return (
    <Modal open onClose={onClose} title={`تعدیل موجودی — ${str(product, "title")}`}>
      <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4">
        {variants.length > 0 && (
          <div>
            <label className="mb-1 block text-sm font-medium">{VARIANT_FIELD}</label>
            <Controller control={control} name="variant" render={({ field }) => (
              <Select
                label={VARIANT_FIELD} value={field.value} onChange={field.onChange} invalid={Boolean(formState.errors.variant)} placeholder="انتخاب کنید"
                options={variantOptions(variants)}
              />
            )} />
            <FieldError message={formState.errors.variant?.message} />
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm font-medium">دلیل تغییر</label>
          <Controller control={control} name="kind" render={({ field }) => (
            <Select label="دلیل تغییر" value={field.value} onChange={(next) => next && field.onChange(next)} options={adjustKinds.map((item) => ({ value: item.value, label: item.label, description: item.hint }))} />
          )} />
        </div>
        {kind.direction === null && (
          <div role="radiogroup" aria-label="نوع تغییر" className="grid grid-cols-2 gap-2">
            {(["in", "out"] as const).map((value) => (
              <button
                key={value} type="button" role="radio" aria-checked={direction === value} onClick={() => setValue("direction", value)}
                className={`transition-smooth rounded-xl border px-3 py-2.5 text-sm ${direction === value ? "border-primary bg-primary-soft text-primary-ink" : "border-border hover:bg-surface-sunken"}`}
              >
                {value === "in" ? "افزایش موجودی" : "کاهش موجودی"}
              </button>
            ))}
          </div>
        )}
        <div>
          <label htmlFor="adjust-quantity" className="mb-1 block text-sm font-medium">تعداد</label>
          <NumericInput id="adjust-quantity" value={quantity} onValueChange={(next) => setValue("quantity", next, { shouldValidate: formState.isSubmitted })} className={inputClass} placeholder="مثلاً ۳" />
          <FieldError message={formState.errors.quantity?.message} />
          <p className="mt-1 text-xs text-fg-muted">موجودی فعلی: {formatNumber(current)} عدد</p>
        </div>
        <div>
          <label htmlFor="adjust-note" className="mb-1 block text-sm font-medium">توضیح (اختیاری)</label>
          <textarea id="adjust-note" rows={2} {...register("note")} className={inputClass} />
          <FieldError message={formState.errors.note?.message} />
        </div>
        <FieldError message={formState.errors.root?.server?.message} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>انصراف</Button>
          <Button type="submit" disabled={formState.isSubmitting}>ثبت تغییر</Button>
        </div>
      </form>
    </Modal>
  );
}
