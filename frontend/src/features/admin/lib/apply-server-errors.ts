import type { UseFormSetError } from "react-hook-form";

import type { FieldDef, FormValues } from "@/features/admin/lib/fields";
import { splitServerErrors } from "@/features/admin/lib/server-errors";

/**
 * Attach a failed response's errors to the matching inputs of a react-hook-form form.
 * Errors that match no input land on `root.server` so the form can still show them.
 */
export function applyServerErrors(setError: UseFormSetError<FormValues>, errors: unknown, fields: FieldDef[]): void {
  const keyOf = (field: FieldDef) => field.payloadKey ?? field.name;
  const { fields: byKey, general } = splitServerErrors(errors, fields.map(keyOf));
  let focused = false;
  for (const field of fields) {
    const message = byKey[keyOf(field)];
    if (!message) continue;
    setError(field.name, { type: "server", message }, { shouldFocus: !focused });
    focused = true;
  }
  if (general) setError("root.server", { type: "server", message: general });
}
