import Link from "next/link";

import { Card } from "@/features/admin/components/ui/card";
import { StarRating } from "@/components/ui/star-rating";
import { rows, str, num } from "@/features/admin/lib/row";
import type { Row } from "@/features/admin/lib/api";
import { formatDay } from "@/lib/format";

/** The free-text "cons" shoppers write on reviews; nothing else on the site surfaces them, so staff see them here. */
export function NegativePointsCard({ community }: { community: Row }) {
  const items = rows(community, "recent_negative_points");
  return (
    <Card title="نکات منفی اخیر کاربران" className="lg:col-span-3">
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-fg-muted">هنوز نکته‌ی منفی‌ای در دیدگاه‌ها ثبت نشده است.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {items.map((item) => (
            <li key={str(item, "review_id")} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <Link href="/admin/reviews" className="text-sm font-medium hover:text-primary-ink">{str(item, "product")}</Link>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                  <StarRating value={num(item, "rating")} />
                  {(item.cons as unknown[]).filter((v): v is string => typeof v === "string").join(" · ")}
                </p>
              </div>
              <span className="shrink-0 text-xs text-fg-muted">{formatDay(str(item, "created_at"))}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
