import type { Tone } from "@/features/admin/components/ui/tone-badge";

export const kindOptions = [
  { value: "asset", label: "دارایی" },
  { value: "liability", label: "بدهی" },
  { value: "equity", label: "حقوق صاحبان سرمایه" },
  { value: "revenue", label: "درآمد" },
  { value: "cost", label: "بهای تمام‌شده" },
  { value: "expense", label: "هزینه" },
];

export const natureOptions = [
  { value: "debit", label: "بدهکار" },
  { value: "credit", label: "بستانکار" },
];

export const labelOf = (options: { value: string; label: string }[], value: string): string =>
  options.find((option) => option.value === value)?.label ?? value;

export const kindTone: Record<string, Tone> = { asset: "primary", liability: "warning", equity: "neutral", revenue: "success", cost: "danger", expense: "danger" };
