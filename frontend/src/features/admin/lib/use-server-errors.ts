import { useCallback, useState } from "react";

import type { ApiResult } from "@/lib/api/envelope";
import { splitServerErrors, type SplitErrors } from "@/features/admin/lib/server-errors";

const EMPTY: SplitErrors = { fields: {} };

export interface ServerErrors {
  /** Error to show under the input with this server-side name. */
  of: (name: string) => string | undefined;
  /** Error that belongs to no specific input. */
  general: string | undefined;
  /** Store the errors of a failed result; clears them after a successful one. */
  capture: (result: ApiResult<unknown>) => void;
  /** Drop the error of one input (call when the user edits it). */
  clear: (name: string) => void;
  reset: () => void;
}

/** Server-side validation errors for forms that are not driven by react-hook-form. */
export function useServerErrors(names: readonly string[]): ServerErrors {
  const [errors, setErrors] = useState<SplitErrors>(EMPTY);
  const key = names.join("|");

  const capture = useCallback(
    (result: ApiResult<unknown>) => setErrors(result.ok ? EMPTY : splitServerErrors(result.errors, key.split("|"))),
    [key],
  );
  const clear = useCallback(
    (name: string) => setErrors((current) => (name in current.fields ? { ...current, fields: Object.fromEntries(Object.entries(current.fields).filter(([k]) => k !== name)) } : current)),
    [],
  );
  const reset = useCallback(() => setErrors(EMPTY), []);

  return { of: (name) => errors.fields[name], general: errors.general, capture, clear, reset };
}
