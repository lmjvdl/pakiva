import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { isStockStatus, statusMeta } from "@/features/inventory/lib/labels";

export function StockBadge({ status }: { status: string }) {
  if (!isStockStatus(status)) return null;
  const meta = statusMeta[status];
  return <ToneBadge tone={meta.tone}>{meta.label}</ToneBadge>;
}
