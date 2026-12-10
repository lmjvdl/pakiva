import { flattenError } from "@/features/admin/lib/server-errors";

/** One readable line for the field errors of a failed response (empty when there is none). */
export const serverErrorText = (errors: unknown): string => flattenError(errors) ?? "";
