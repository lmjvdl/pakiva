import { normalize } from "@/components/ui/select/normalize";
import type { Row } from "@/features/admin/lib/api";
import { num, str } from "@/features/admin/lib/row";

const latinDigits = (text: string): string => text.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)));
const words = (text: string): string[] => latinDigits(normalize(text)).split(/\s+/).filter(Boolean);

export interface CounterOption {
  name: string;
  stock: number;
}

/** Varieties to choose from before the colors; empty when the units are few enough to list directly (one per variety, or colors only). */
export function counterOptions(variants: Row[]): CounterOption[] {
  const stocks = new Map<string, number>();
  for (const variant of variants) stocks.set(str(variant, "option_name"), (stocks.get(str(variant, "option_name")) ?? 0) + num(variant, "stock"));
  if (stocks.size < 2 || stocks.size === variants.length) return [];
  return [...stocks].map(([name, stock]) => ({ name, stock }));
}

/** The variety the seller most likely wants: the one their search names, else the first in stock. */
export function likelyOption(options: CounterOption[], query: string): string {
  const typed = new Set(words(query));
  const score = (option: CounterOption): number => words(option.name).filter((word) => typed.has(word)).length;
  const best = Math.max(0, ...options.map(score));
  const candidates = best > 0 ? options.filter((option) => score(option) === best) : options;
  return (candidates.find((option) => option.stock > 0) ?? candidates[0])?.name ?? "";
}
