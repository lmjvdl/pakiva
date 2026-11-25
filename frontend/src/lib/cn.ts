type ClassValue = string | false | null | undefined;

/** Join truthy class names. */
export const cn = (...values: ClassValue[]): string => values.filter(Boolean).join(" ");
