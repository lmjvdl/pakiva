"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { JalaliDateTimePicker } from "@/components/ui/jalali-datetime-picker";
import { PriceInput } from "@/components/ui/price-input";
import { Select } from "@/components/ui/select";
import { formatToman } from "@/lib/format";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { adminAction } from "@/features/admin/lib/api";
import { useOptions } from "@/features/admin/lib/use-options";
import { serverErrorText } from "@/features/inventory/lib/server-message";
import { columnTotal, entryPayload, entrySchema, type EntryLineValues, type EntryValues } from "@/features/accounting/lib/schemas";

const inputClass = "w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary";
const emptyLine: EntryLineValues = { account: "", debit: "", credit: "", description: "" };
const accountSource = { path: "accounting/accounts/", labelKey: "title", query: { is_postable: "true", is_active: "true" } };

/** Manual journal entry: a date, a description and the debit/credit lines. Shows the running balance. */
export function EntryForm({ onSaved }: { onSaved: () => void }) {
  const accounts = useOptions(accountSource);
  const { register, control, handleSubmit, setError, setValue, formState } = useForm<EntryValues>({
    resolver: zodResolver(entrySchema),
    defaultValues: { date: "", description: "", lines: [emptyLine, emptyLine] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const lines = useWatch({ control, name: "lines" });
  const debit = columnTotal(lines, "debit");
  const credit = columnTotal(lines, "credit");

  const onSubmit = handleSubmit(async (values) => {
    const result = await adminAction("POST", "accounting/entries/", entryPayload(values));
    if (result.ok) {
      onSaved();
      return;
    }
    setError("root.server", { type: "server", message: serverErrorText(result.errors) });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-sm font-medium">تاریخ سند</label>
          <Controller control={control} name="date" render={({ field }) => (
            <JalaliDateTimePicker dateOnly value={field.value ? `${field.value}T00:00` : ""} onChange={(next) => field.onChange(next.slice(0, 10))} />
          )} />
          <FieldError message={formState.errors.date?.message} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="entry-description" className="mb-1 block text-sm font-medium">شرح سند</label>
          <input id="entry-description" {...register("description")} className={inputClass} />
          <FieldError message={formState.errors.description?.message} />
        </div>
      </div>
      <div className="grid gap-3">
        {fields.map((field, index) => {
          const lineErrors = formState.errors.lines?.[index];
          return (
            <div key={field.id} className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <Controller control={control} name={`lines.${index}.account`} render={({ field: accountField }) => (
                  <Select label="سرفصل" value={accountField.value} onChange={accountField.onChange} options={accounts} placeholder="انتخاب سرفصل" />
                )} />
                <FieldError message={lineErrors?.account?.message} />
              </div>
              <div className="sm:col-span-3">
                <PriceInput aria-label="بدهکار (تومان)" placeholder="بدهکار" value={lines[index]?.debit ?? ""} className={inputClass}
                  onValueChange={(next) => { setValue(`lines.${index}.debit`, next); if (next) setValue(`lines.${index}.credit`, ""); }} />
              </div>
              <div className="sm:col-span-3">
                <PriceInput aria-label="بستانکار (تومان)" placeholder="بستانکار" value={lines[index]?.credit ?? ""} className={inputClass}
                  onValueChange={(next) => { setValue(`lines.${index}.credit`, next); if (next) setValue(`lines.${index}.debit`, ""); }} />
              </div>
              <div className="flex items-start justify-end sm:col-span-2">
                <button type="button" aria-label="حذف ردیف" disabled={fields.length <= 2} onClick={() => remove(index)} className="rounded-lg p-2 text-danger hover:bg-danger/10 disabled:opacity-30"><Trash2 className="size-4" /></button>
              </div>
              <input aria-label="توضیح ردیف" placeholder="توضیح ردیف (اختیاری)" {...register(`lines.${index}.description`)} className={`${inputClass} sm:col-span-12`} />
            </div>
          );
        })}
        <FieldError message={formState.errors.lines?.message ?? formState.errors.lines?.root?.message} />
        <Button variant="soft" className="justify-self-start" onClick={() => append(emptyLine)}><Plus className="size-4" />افزودن ردیف</Button>
      </div>
      <FieldError message={formState.errors.root?.server?.message} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          بدهکار: <b>{formatToman(debit)}</b> — بستانکار: <b>{formatToman(credit)}</b>
          {debit !== credit && <span className="ms-2 text-danger">اختلاف {formatToman(Math.abs(debit - credit))}</span>}
        </p>
        <Button type="submit" disabled={formState.isSubmitting || debit !== credit || debit === 0}>ثبت سند</Button>
      </div>
    </form>
  );
}
