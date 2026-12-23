"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { NumericInput } from "@/components/ui/numeric-input";
import { PriceInput } from "@/components/ui/price-input";
import { Select } from "@/components/ui/select";
import { formatToman } from "@/lib/format";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { rows, str } from "@/features/admin/lib/row";
import { useOptions } from "@/features/admin/lib/use-options";
import { ProductPicker } from "@/features/inventory/components/product-picker";
import { receiptLineTotal, receiptPayload, receiptSchema, splitSerials, type ReceiptLineValues, type ReceiptValues } from "@/features/inventory/lib/schemas";
import { serverErrorText } from "@/features/inventory/lib/server-message";
import { VARIANT_FIELD, variantOptions } from "@/features/inventory/lib/variant-options";

const inputClass = "w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary";
const emptyLine: ReceiptLineValues = { product: "", variant: "", quantity: "", unit_cost: "", serials: "" };
const supplierSource = { path: "inventory/suppliers/", labelKey: "name", query: { is_active: "true" } };

const initialValues = (receipt: Row | null): ReceiptValues => ({
  supplier: receipt && str(receipt, "supplier") ? str(receipt, "supplier") : "",
  invoice_number: receipt ? str(receipt, "invoice_number") : "",
  note: receipt ? str(receipt, "note") : "",
  lines: receipt
    ? rows(receipt, "lines").map((line) => ({ product: str(line, "product"), variant: str(line, "variant"), quantity: str(line, "quantity"), unit_cost: str(line, "unit_cost"), serials: Array.isArray(line.serials) ? line.serials.join("\n") : "" }))
    : [emptyLine],
});

/** Products already chosen on an existing receipt, keyed by id, so edit mode shows their names and colors. */
const knownProducts = (receipt: Row | null): Record<string, Row> =>
  Object.fromEntries(rows(receipt ?? {}, "lines").map((line) => [str(line, "product"), { id: line.product, title: line.product_title, sku: line.sku, stock: 0, variants: line.variant ? [{ id: line.variant, variant_label: line.variant_label }] : [], tracks_serials: line.tracks_serials === true } satisfies Row]));

interface ReceiptFormProps {
  /** Draft being edited, or null to record a new receipt. */
  receipt: Row | null;
  onSaved: () => void;
}

/** Create or edit a draft goods-received receipt: supplier, invoice number and the product lines. */
export function ReceiptForm({ receipt, onSaved }: ReceiptFormProps) {
  const suppliers = useOptions(supplierSource);
  const [products, setProducts] = useState<Record<string, Row>>(() => knownProducts(receipt));
  const { register, control, handleSubmit, setError, setValue, formState } = useForm<ReceiptValues>({ resolver: zodResolver(receiptSchema), defaultValues: initialValues(receipt) });
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const lines = useWatch({ control, name: "lines" });
  const total = lines.reduce((sum, line) => sum + receiptLineTotal(line), 0);

  const onSubmit = handleSubmit(async (values) => {
    const path = receipt ? `inventory/receipts/${str(receipt, "id")}/` : "inventory/receipts/";
    const result = await adminAction(receipt ? "PATCH" : "POST", path, receiptPayload(values));
    if (result.ok) {
      onSaved();
      return;
    }
    setError("root.server", { type: "server", message: serverErrorText(result.errors) });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">تأمین‌کننده</label>
          <Controller control={control} name="supplier" render={({ field }) => (
            <Select label="تأمین‌کننده" value={field.value} onChange={field.onChange} options={suppliers} clearable placeholder="انتخاب (اختیاری)" />
          )} />
        </div>
        <div>
          <label htmlFor="receipt-invoice" className="mb-1 block text-sm font-medium">شماره فاکتور</label>
          <input id="receipt-invoice" dir="ltr" {...register("invoice_number")} className={inputClass} />
          <FieldError message={formState.errors.invoice_number?.message} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3">
        {fields.map((field, index) => {
          const productId = lines[index]?.product ?? "";
          const product = products[productId] ?? null;
          const variants = product ? rows(product, "variants") : [];
          const lineErrors = formState.errors.lines?.[index];
          return (
            <div key={field.id} className="grid grid-cols-1 gap-3 rounded-xl border border-border p-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <ProductPicker
                  label="کالا" value={product} invalid={Boolean(lineErrors?.product)}
                  onChange={(next) => {
                    if (next) setProducts((current) => ({ ...current, [str(next, "id")]: next }));
                    setValue(`lines.${index}.product`, next ? str(next, "id") : "", { shouldValidate: formState.isSubmitted });
                    setValue(`lines.${index}.variant`, "");
                  }}
                />
                <FieldError message={lineErrors?.product?.message} />
                {variants.length > 0 && (
                  <div className="mt-2">
                    <Controller control={control} name={`lines.${index}.variant`} render={({ field: variantField }) => (
                      <Select label={VARIANT_FIELD} value={variantField.value} onChange={variantField.onChange} placeholder="انتخاب تنوع / رنگ"
                        options={variantOptions(variants)} />
                    )} />
                  </div>
                )}
              </div>
              <div className="sm:col-span-2">
                <NumericInput aria-label="تعداد" readOnly={product?.tracks_serials === true} placeholder="تعداد" value={lines[index]?.quantity ?? ""} onValueChange={(next) => setValue(`lines.${index}.quantity`, next, { shouldValidate: formState.isSubmitted })} className={inputClass} />
                <FieldError message={lineErrors?.quantity?.message} />
              </div>
              <div className="sm:col-span-4">
                <PriceInput aria-label="قیمت خرید واحد (تومان)" placeholder="قیمت خرید واحد (تومان)" value={lines[index]?.unit_cost ?? ""} onValueChange={(next) => setValue(`lines.${index}.unit_cost`, next, { shouldValidate: formState.isSubmitted })} className={inputClass} />
                <FieldError message={lineErrors?.unit_cost?.message} />
              </div>
              {product?.tracks_serials === true && (
                <div className="sm:col-span-12">
                  <label className="mb-1 block text-sm font-medium">سریال/IMEI هر دستگاه (هر خط یک سریال)</label>
                  <textarea
                    dir="ltr" rows={3} value={lines[index]?.serials ?? ""} aria-label="سریال‌ها" className={inputClass}
                    onChange={(event) => {
                      setValue(`lines.${index}.serials`, event.target.value);
                      setValue(`lines.${index}.quantity`, String(splitSerials(event.target.value).length || ""), { shouldValidate: formState.isSubmitted });
                    }}
                  />
                </div>
              )}
              <div className="flex items-start justify-end sm:col-span-1">
                <button type="button" aria-label="حذف ردیف" disabled={fields.length === 1} onClick={() => remove(index)} className="rounded-lg p-2 text-danger hover:bg-danger/10 disabled:opacity-30"><Trash2 className="size-4" /></button>
              </div>
            </div>
          );
        })}
        <FieldError message={formState.errors.lines?.message ?? formState.errors.lines?.root?.message} />
        <Button variant="soft" className="justify-self-start" onClick={() => append(emptyLine)}><Plus className="size-4" />افزودن کالا</Button>
      </div>
      <div>
        <label htmlFor="receipt-note" className="mb-1 block text-sm font-medium">توضیحات</label>
        <textarea id="receipt-note" rows={2} {...register("note")} className={inputClass} />
      </div>
      <FieldError message={formState.errors.root?.server?.message} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">جمع رسید: <b>{formatToman(total)}</b></p>
        <Button type="submit" disabled={formState.isSubmitting}>{receipt ? "ذخیره‌ی پیش‌نویس" : "ثبت پیش‌نویس رسید"}</Button>
      </div>
    </form>
  );
}
