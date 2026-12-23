"use client";

import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";

import { JalaliDateTimePicker } from "@/components/ui/jalali-datetime-picker";
import { NumericInput } from "@/components/ui/numeric-input";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import { PriceInput } from "@/components/ui/price-input";
import { cn } from "@/lib/cn";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { MultiSelectField } from "@/features/admin/components/forms/multi-select-field";
import { RemoteSelect } from "@/features/admin/components/forms/remote-select";
import { VariantField } from "@/features/admin/components/forms/variant-field";
import { Select } from "@/components/ui/select";
import type { FieldDef, FormValues } from "@/features/admin/lib/fields";

const defaultInputClass =
  "w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary disabled:opacity-50";
const compactInputClass =
  "w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm outline-none transition-smooth focus:border-primary disabled:opacity-50";

interface FieldRendererProps {
  field: FieldDef;
  register: UseFormRegister<FormValues>;
  control: Control<FormValues>;
  errors: FieldErrors<FormValues>;
  currentImage?: string | null;
  /** Tighter fields for dense screens such as the product editor. */
  compact?: boolean;
}

/** Renders one field definition with label, hint and error. */
export function FieldRenderer({ field, register, control, errors, currentImage, compact = false }: FieldRendererProps) {
  const inputClass = compact ? compactInputClass : defaultInputClass;
  const error = errors[field.name]?.message;
  const id = `f-${field.name}`;

  if (field.kind === "variant") return <VariantField field={field} control={control} />;

  let control_: React.ReactNode;
  switch (field.kind) {
    case "textarea":
    case "lines":
      control_ = <textarea id={id} rows={field.kind === "lines" ? 4 : 3} dir={field.ltr ? "ltr" : undefined} {...register(field.name)} className={inputClass} />;
      break;
    case "richtext":
      control_ = (
        <Controller
          control={control}
          name={field.name}
          render={({ field: { value, onChange } }) => <RichTextEditor id={id} value={typeof value === "string" ? value : ""} onChange={onChange} invalid={Boolean(error)} />}
        />
      );
      break;
    case "checkbox":
      control_ = (
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input id={id} type="checkbox" {...register(field.name)} className="size-4 accent-primary" />
          {field.label}
        </label>
      );
      break;
    case "select":
      control_ = (
        <Controller
          control={control}
          name={field.name}
          render={({ field: { value, onChange } }) => {
            const shared = { id, label: field.label, value: value === null || value === undefined ? "" : String(value), onChange, clearable: !field.required, placeholder: field.required ? "انتخاب کنید" : "—", invalid: Boolean(error) };
            return field.optionsFrom && !field.options ? <RemoteSelect {...shared} source={field.optionsFrom} /> : <Select {...shared} options={field.options ?? []} />;
          }}
        />
      );
      break;
    case "multiselect":
      control_ = (
        <Controller
          control={control}
          name={field.name}
          render={({ field: { value, onChange } }) => (
            <MultiSelectField id={id} label={field.label} value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} source={field.optionsFrom} staticOptions={field.options} />
          )}
        />
      );
      break;
    case "image":
      control_ = (
        <div className="flex items-center gap-3">
          {currentImage && <span className="text-xs text-fg-muted">فایل فعلی ثبت شده است</span>}
          <input id={id} type="file" accept="image/*" {...register(field.name)} className={inputClass} />
        </div>
      );
      break;
    case "file":
      control_ = <input id={id} type="file" accept=".jsx,.tsx,.js,.txt" {...register(field.name)} className={inputClass} />;
      break;
    case "date":
      control_ = (
        <Controller
          control={control}
          name={field.name}
          render={({ field: { value, onChange } }) => (
            <JalaliDateTimePicker id={id} dateOnly value={value ? `${String(value)}T00:00` : ""} onChange={(next) => onChange(next.slice(0, 10))} />
          )}
        />
      );
      break;
    case "datetime":
      control_ = (
        <Controller
          control={control}
          name={field.name}
          render={({ field: { value, onChange } }) => <JalaliDateTimePicker id={id} value={String(value ?? "")} onChange={onChange} />}
        />
      );
      break;
    case "price":
      control_ = (
        <Controller
          control={control}
          name={field.name}
          render={({ field: { value, onChange } }) => <PriceInput id={id} value={String(value ?? "")} onValueChange={onChange} className={inputClass} />}
        />
      );
      break;
    case "color":
      control_ = (
        <Controller
          control={control}
          name={field.name}
          render={({ field: { value, onChange } }) => {
            const hex = String(value ?? "");
            return (
              <div className="flex items-center gap-2">
                <input id={id} type="color" value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : "#000000"} onChange={(event) => onChange(event.target.value.toUpperCase())} className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-border bg-surface p-1" />
                <input dir="ltr" aria-label={field.label} value={hex} onChange={(event) => onChange(event.target.value)} className={inputClass} />
              </div>
            );
          }}
        />
      );
      break;
    case "number":
      control_ = (
        <Controller
          control={control}
          name={field.name}
          render={({ field: { value, onChange } }) => (
            <NumericInput id={id} decimal stepper={field.stepper !== false} value={String(value ?? "")} onValueChange={onChange} readOnly={field.readOnly} className={cn(inputClass, field.readOnly && "opacity-60")} />
          )}
        />
      );
      break;
    case "password":
      control_ = <input id={id} type="password" autoComplete="new-password" dir="ltr" placeholder={field.secret ? "برای حفظ مقدار فعلی خالی بگذارید" : undefined} {...register(field.name)} className={inputClass} />;
      break;
    default:
      control_ = <input id={id} dir={field.ltr ? "ltr" : undefined} {...register(field.name)} className={inputClass} />;
  }

  return (
    <div className={cn(field.span === 2 && "sm:col-span-2")}>
      {field.kind !== "checkbox" && <label htmlFor={id} className="mb-1 block text-xs font-medium text-fg-muted">{field.label}{field.required && " *"}</label>}
      {control_}
      {field.hint && <p className="mt-1 text-xs text-fg-muted">{field.hint}</p>}
      <FieldError message={typeof error === "string" ? error : undefined} />
    </div>
  );
}
