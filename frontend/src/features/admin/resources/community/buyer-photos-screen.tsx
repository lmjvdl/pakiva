"use client";

import type { Column } from "@/features/admin/components/ui/data-table";
import { rows as rowsOf, record, str } from "@/features/admin/lib/row";
import { ModerationQueue, statusBadge } from "@/features/admin/resources/community/moderation-queue";
import { formatDateTime } from "@/lib/format";
import { mediaUrl } from "@/lib/media";

const columns: Column[] = [
  {
    key: "photos", label: "تصاویر", primary: true, className: "min-w-72",
    render: (r) => (
      <ul className="flex flex-wrap gap-3">
        {rowsOf(r, "photos").map((photo) => (
          <li key={str(photo, "id")} className="flex w-28 flex-col gap-1">
            <a href={mediaUrl(str(photo, "image")) ?? undefined} target="_blank" rel="noreferrer" className="block size-28 overflow-hidden rounded-xl border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of arbitrary backend media */}
              <img src={mediaUrl(str(photo, "image")) ?? ""} alt={str(photo, "caption")} className="size-full object-cover" />
            </a>
            <span className="line-clamp-3 text-xs text-fg-muted">{str(photo, "caption") || "—"}</span>
          </li>
        ))}
      </ul>
    ),
  },
  { key: "product", label: "محصول", render: (r) => <span className="line-clamp-2 max-w-48 text-xs">{str(record(r, "product"), "title")}</span> },
  { key: "user", label: "کاربر", render: (r) => <span dir="ltr" className="text-start font-mono text-xs">{str(record(r, "user"), "mobile")}</span> },
  { key: "created_at", label: "تاریخ", render: (r) => <span className="text-xs">{formatDateTime(str(r, "created_at"))}</span> },
  { key: "status", label: "وضعیت", render: statusBadge },
];

export function BuyerPhotosAdminScreen() {
  return (
    <ModerationQueue
      title="تصاویر ارسالی خریداران" endpoint="community/buyer-photos/" columns={columns}
      description="خریداران تا ۴ تصویر همراه با توضیح برای هر محصول ارسال می‌کنند. پس از تأیید شما در بخش «خریداران» گالری محصول نمایش داده می‌شود."
    />
  );
}
