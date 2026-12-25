import { NegativePointsCard } from "@/features/admin/components/negative-points-card";
import { Card } from "@/features/admin/components/ui/card";
import type { Row } from "@/features/admin/lib/api";
import { num } from "@/features/admin/lib/row";
import { formatNumber } from "@/lib/format";

/** What shoppers say: rating totals and the latest negative points. */
export function CommunityCards({ community }: { community: Row }) {
  if (Object.keys(community).length === 0) return null;
  return (
    <>
      <Card title="دیدگاه و امتیاز محصولات">
        <dl className="grid grid-cols-3 gap-3 text-center">
          {[
            ["دیدگاه منتشرشده", formatNumber(num(community, "reviews_total"))],
            ["میانگین امتیاز", num(community, "avg_rating") ? formatNumber(num(community, "avg_rating")) : "—"],
            ["دیدگاه ۱ یا ۲ ستاره", formatNumber(num(community, "low_rated"))],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse"><dt className="text-xs text-fg-muted">{label}</dt><dd className="text-xl font-black">{value}</dd></div>
          ))}
        </dl>
      </Card>
      <NegativePointsCard community={community} />
    </>
  );
}
