"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { CharCount } from "@/features/community/components/char-count";
import { fieldClass } from "@/features/community/lib/field-class";
import { notify, requestJson } from "@/lib/api/client";
import { strings } from "@/lib/strings";

interface BodyFormProps {
  /** Validates `{ body }`. */
  schema: z.ZodType<{ body: string }, { body: string }>;
  /** Backend endpoint (through the BFF) receiving `{ body, ...extra }`. */
  path: string;
  extra?: Record<string, unknown>;
  label: string;
  placeholder: string;
  submitLabel: string;
  maxLength: number;
  rows?: number;
  onDone: () => void;
  onCancel?: () => void;
}

/** Single-textarea submit form shared by questions, answers and comments. */
export function BodyForm({ schema, path, extra, label, placeholder, submitLabel, maxLength, rows = 3, onDone, onCancel }: BodyFormProps) {
  const { register, handleSubmit, control, reset, formState } = useForm<{ body: string }>({
    resolver: zodResolver(schema), defaultValues: { body: "" },
  });

  const onSubmit = handleSubmit(async ({ body }) => {
    const result = await requestJson({ method: "POST", path, body: { body, ...extra }, schema: z.unknown() });
    notify(result);
    if (!result.ok) return;
    reset();
    onDone();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
      <label htmlFor={`${path}-body`} className="text-xs text-fg-muted">{label}</label>
      <textarea id={`${path}-body`} rows={rows} maxLength={maxLength} placeholder={placeholder} {...register("body")} className={fieldClass} />
      <div className="flex items-center justify-between gap-2 text-xs">
        <span role="alert" className="text-danger">{formState.errors.body?.message}</span>
        <CharCount control={control} name="body" max={maxLength} />
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={formState.isSubmitting}>{submitLabel}</Button>
        {onCancel && <Button variant="ghost" onClick={onCancel}>{strings.cancel}</Button>}
      </div>
    </form>
  );
}
