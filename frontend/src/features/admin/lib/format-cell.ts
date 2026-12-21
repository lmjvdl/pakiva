import { formatNumber } from "@/lib/format";

const percentKeys = new Set(["margin", "share_of_revenue"]);
const statusLabels: Record<string, string> = { paid: "موفق", failed: "ناموفق", pending: "در انتظار" };

/** Human formatting for report cells by key/value type. */
export function formatCell(key: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "number") return percentKeys.has(key) ? `${formatNumber(value)}٪` : formatNumber(value);
  if (key === "status" && typeof value === "string") return statusLabels[value] ?? value;
  return String(value);
}

export type SummaryFormat = "toman" | "number" | "percent" | "hours" | "rating";

export function formatSummary(value: unknown, format: SummaryFormat): string {
  if (typeof value !== "number") return "—";
  switch (format) {
    case "toman": return `${formatNumber(value)} تومان`;
    case "percent": return `${formatNumber(value)}٪`;
    case "hours": return `${formatNumber(value)} ساعت`;
    case "rating": return `${formatNumber(value)} از ۵`;
    default: return formatNumber(value);
  }
}
