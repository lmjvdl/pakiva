"use client";

import { useWatch, type Control, type FieldPath, type FieldValues } from "react-hook-form";

import { formatNumber } from "@/lib/format";

interface CharCountProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  max: number;
}

/** Live "typed / max" counter for a text field. */
export function CharCount<T extends FieldValues>({ control, name, max }: CharCountProps<T>) {
  const value: unknown = useWatch({ control, name });
  const length = typeof value === "string" ? value.length : 0;
  return <span className="text-xs text-fg-muted">{formatNumber(length)} / {formatNumber(max)}</span>;
}
