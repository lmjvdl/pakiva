"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { useOptions } from "@/features/admin/lib/use-options";
import { stocktakePayload, stocktakeSchema, type StocktakeValues } from "@/features/inventory/lib/schemas";
import { serverErrorText } from "@/features/inventory/lib/server-message";

const inputClass = "w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary";
const categorySource = { path: "catalog/categories/tree/", labelKey: "name", tree: true };
const brandSource = { path: "catalog/brands/", labelKey: "name" };

/** Start a counting session, optionally limited to one category (with its subcategories) and/or brand. */
export function StocktakeNewForm({ onCreated }: { onCreated: (stocktake: Row) => void }) {
  const categories = useOptions(categorySource);
  const brands = useOptions(brandSource);
  const { register, control, handleSubmit, setError, formState } = useForm<StocktakeValues>({
    resolver: zodResolver(stocktakeSchema),
    defaultValues: { title: "", note: "", category: "", brand: "" },
  });
  const onSubmit = handleSubmit(async (values) => {
    const result = await adminAction("POST", "inventory/stocktakes/", stocktakePayload(values));
    if (result.ok) {
      onCreated(result.data);
      return;
    }
    setError("root.server", { type: "server", message: serverErrorText(result.errors) });
  });
  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4">
      <div>
        <label htmlFor="stocktake-title" className="mb-1 block text-sm font-medium">عنوان (اختیاری)</label>
        <input id="stocktake-title" {...register("title")} placeholder="مثلاً انبارگردانی پایان سال" className={inputClass} />
        <FieldError message={formState.errors.title?.message} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">فقط این دسته</label>
          <Controller control={control} name="category" render={({ field }) => <Select label="دسته" value={field.value} onChange={field.onChange} options={categories} clearable placeholder="همه‌ی دسته‌ها" />} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">فقط این برند</label>
          <Controller control={control} name="brand" render={({ field }) => <Select label="برند" value={field.value} onChange={field.onChange} options={brands} clearable placeholder="همه‌ی برندها" />} />
        </div>
      </div>
      <div>
        <label htmlFor="stocktake-note" className="mb-1 block text-sm font-medium">توضیحات</label>
        <textarea id="stocktake-note" rows={2} {...register("note")} className={inputClass} />
      </div>
      <FieldError message={formState.errors.root?.server?.message} />
      <div className="flex justify-end"><Button type="submit" disabled={formState.isSubmitting}>شروع شمارش</Button></div>
    </form>
  );
}
