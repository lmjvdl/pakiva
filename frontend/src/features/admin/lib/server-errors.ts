const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Flatten a DRF error node (string | list | nested object) into one readable line. */
export function flattenError(node: unknown): string | undefined {
  if (typeof node === "string") return node;
  const parts = (Array.isArray(node) ? node : isRecord(node) ? Object.values(node) : [])
    .map(flattenError)
    .filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" ") : undefined;
}

export interface ListErrors {
  /** Error for each submitted list item, by its position in the payload. */
  items: (string | undefined)[];
  /** Error that applies to the list as a whole. */
  general?: string;
}

/** Read the errors of a nested many=True serializer field (e.g. `attributes`, `variants`). */
export function listErrors(errors: unknown, key: string): ListErrors {
  const node = isRecord(errors) ? errors[key] : undefined;
  if (!Array.isArray(node)) return { items: [], general: flattenError(node) };
  const nested = node.every((entry) => isRecord(entry));
  return nested ? { items: node.map(flattenError) } : { items: [], general: flattenError(node) };
}

/** Top-level field errors keyed by field name (first message only). */
export function fieldErrors(errors: unknown, names: string[]): Record<string, string> {
  if (!isRecord(errors)) return {};
  const result: Record<string, string> = {};
  for (const name of names) {
    const message = flattenError(errors[name]);
    if (message) result[name] = message;
  }
  return result;
}

export interface SplitErrors {
  /** Message per input, keyed by the input's server-side name. */
  fields: Record<string, string>;
  /** Errors that match no known input (shown at the end of the form). */
  general?: string;
}

/** Split a server error payload into per-input messages and everything else. */
export function splitServerErrors(errors: unknown, names: readonly string[]): SplitErrors {
  const fields = fieldErrors(errors, [...names]);
  if (!isRecord(errors)) return { fields, general: flattenError(errors) };
  const rest = Object.entries(errors)
    .filter(([key]) => !names.includes(key))
    .map(([, node]) => flattenError(node))
    .filter((part): part is string => Boolean(part));
  return { fields, general: rest.length > 0 ? rest.join(" ") : undefined };
}
