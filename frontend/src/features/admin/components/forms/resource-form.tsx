"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/features/admin/components/ui/field-error";
import type { Row } from "@/features/admin/lib/api";
import { adminSubmit } from "@/features/admin/lib/api";
import { buildSchema, toFormValues, toPayload, type FieldDef, type FormValues } from "@/features/admin/lib/fields";
import { applyServerErrors } from "@/features/admin/lib/apply-server-errors";
import { FieldRenderer } from "@/features/admin/components/forms/field-renderer";

interface ResourceFormProps {
  fields: FieldDef[];
  /** Endpoint collection path, e.g. "catalog/brands/". */
  endpoint: string;
  row: Row | null;
  /** Initial values for a new record. */
  defaults?: Row;
  /** Override the request (e.g. an action endpoint) instead of the collection create/update URL. */
  submit?: { method: "POST" | "PATCH" | "PUT"; path: string };
  /** Reshape the flat form payload before sending (e.g. nest fields into a list). */
  transform?: (payload: Record<string, unknown>) => Record<string, unknown>;
  onSaved: (row: Row) => void;
  submitLabel?: string;
}

/** Generic create/edit form driven by field definitions. Messages come from the backend. */
export function ResourceForm({ fields, endpoint, row, defaults, submit, transform, onSaved, submitLabel = "ذخیره" }: ResourceFormProps) {
  const isEdit = row !== null;
  const schema = useMemo(() => buildSchema(fields, isEdit), [fields, isEdit]);
  const { register, control, handleSubmit, setError, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(fields, row ?? defaults ?? null),
  });

  const onSubmit = handleSubmit(async (values) => {
    const built = toPayload(fields, values, isEdit);
    const payload = transform && !(built instanceof FormData) ? transform(built) : built;
    const path = submit?.path ?? (isEdit ? `${endpoint}${String(row.id ?? row.slug)}/` : endpoint);
    const result = await adminSubmit(submit?.method ?? (isEdit ? "PATCH" : "POST"), path, payload);
    if (result.ok) {
      onSaved(result.data);
      return;
    }
    applyServerErrors(setError, result.errors, fields);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map((field) => (
        <FieldRenderer
          key={field.name}
          field={field}
          register={register}
          control={control}
          errors={formState.errors}
          currentImage={field.kind === "image" ? (typeof row?.[field.name] === "string" ? String(row[field.name]) : null) : undefined}
        />
      ))}
      <FieldError message={formState.errors.root?.server?.message} className="sm:col-span-2" />
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button type="submit" disabled={formState.isSubmitting}>{submitLabel}</Button>
      </div>
    </form>
  );
}
