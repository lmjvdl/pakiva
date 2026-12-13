"use client";

import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";

import { MediaImage } from "@/components/ui/media-image";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/cn";
import { fieldClass } from "@/features/community/lib/field-class";
import type { ReturnFormInput, ReturnReason } from "@/features/returns/schemas";
import type { Order } from "@/features/orders/schemas";
import { formatNumber, formatToman } from "@/lib/format";

interface ReturnLineCardProps {
  index: number;
  item: Order["items"][number];
  selected: boolean;
  reasons: ReturnReason[];
  control: Control<ReturnFormInput>;
  register: UseFormRegister<ReturnFormInput>;
  errors: FieldErrors<ReturnFormInput>;
}

/** One returnable order line: tick it, then pick how many, why, and optionally describe the problem. */
export function ReturnLineCard({ index, item, selected, reasons, control, register, errors }: ReturnLineCardProps) {
  const quantities = Array.from({ length: item.returnable_quantity }, (_, i) => ({ value: String(i + 1), label: formatNumber(i + 1) }));
  const reasonError = errors.lines?.[index]?.reason?.message;
  return (
    <li className={cn("rounded-card border bg-surface-raised p-3 transition-smooth", selected ? "border-primary" : "border-border")}>
      <label className="flex cursor-pointer items-center gap-3">
        <input type="checkbox" {...register(`lines.${index}.selected`)} className="size-5 shrink-0 accent-primary" />
        <span className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-border">
          <MediaImage src={item.image} alt={item.title} sizes="56px" />
        </span>
        <span className="min-w-0 flex-1 text-sm">
          <span className="block truncate font-medium">{item.title}</span>
          <span className="text-xs text-fg-muted">{formatToman(item.unit_price)} · قابل مرجوع: {formatNumber(item.returnable_quantity)} عدد</span>
        </span>
      </label>
      {selected && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {item.returnable_quantity > 1 && (
            <div>
              <label className="mb-1 block text-xs text-fg-muted">تعداد مرجوعی</label>
              <Controller control={control} name={`lines.${index}.quantity`} render={({ field }) => (
                <Select label="تعداد مرجوعی" value={field.value} onChange={field.onChange} options={quantities} />
              )} />
            </div>
          )}
          <div className={item.returnable_quantity > 1 ? undefined : "sm:col-span-2"}>
            <label className="mb-1 block text-xs text-fg-muted">دلیل مرجوعی</label>
            <Controller control={control} name={`lines.${index}.reason`} render={({ field }) => (
              <Select label="دلیل مرجوعی" value={field.value} onChange={field.onChange} invalid={Boolean(reasonError)}
                options={reasons.map((reason) => ({ value: String(reason.id), label: reason.title }))} />
            )} />
            {reasonError && <p role="alert" className="mt-1 text-xs text-danger">{reasonError}</p>}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`line-note-${index}`} className="mb-1 block text-xs text-fg-muted">توضیح مشکل (اختیاری)</label>
            <textarea id={`line-note-${index}`} rows={2} {...register(`lines.${index}.note`)} className={fieldClass} />
          </div>
        </div>
      )}
    </li>
  );
}
