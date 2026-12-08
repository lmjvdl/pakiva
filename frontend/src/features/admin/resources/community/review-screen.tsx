"use client";

import { BadgeCheck, Reply } from "lucide-react";
import { useState } from "react";

import { StarRating } from "@/components/ui/star-rating";
import type { Column } from "@/features/admin/components/ui/data-table";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { bool, num, record, str } from "@/features/admin/lib/row";
import { ModerationQueue, statusBadge } from "@/features/admin/resources/community/moderation-queue";
import { TextActionModal } from "@/features/admin/resources/community/text-action-modal";
import { formatDateTime } from "@/lib/format";

const listOf = (row: Row, key: string): string[] => (Array.isArray(row[key]) ? (row[key] as unknown[]).filter((v): v is string => typeof v === "string") : []);

function ReplyAction({ row, onChanged }: { row: Row; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs text-primary-ink hover:bg-primary-soft">
        <Reply className="size-4" aria-hidden />{str(row, "admin_reply") ? "ویرایش پاسخ" : "پاسخ"}
      </button>
      <TextActionModal
        open={open} onClose={() => setOpen(false)} title="پاسخ فروشگاه به دیدگاه" label="متن پاسخ (خالی = حذف پاسخ)" submitLabel="ثبت پاسخ" required={false}
        initial={str(row, "admin_reply")}
        onSubmit={async (reply) => { const result = await adminAction("POST", `community/reviews/${str(row, "id")}/reply/`, { reply }); if (result.ok) onChanged(); return result.ok; }}
      />
    </>
  );
}

const columns: Column[] = [
  {
    key: "body", label: "دیدگاه", primary: true, className: "max-w-md min-w-64",
    render: (r) => (
      <div className="flex flex-col gap-1">
        <StarRating value={num(r, "rating")} />
        {str(r, "title") && <b className="text-sm">{str(r, "title")}</b>}
        <p className="line-clamp-3 text-sm whitespace-pre-line text-fg-muted">{str(r, "body") || "—"}</p>
        {(listOf(r, "pros").length > 0 || listOf(r, "cons").length > 0) && (
          <p className="text-xs text-fg-muted">＋ {listOf(r, "pros").join("، ") || "—"} · － {listOf(r, "cons").join("، ") || "—"}</p>
        )}
        {str(r, "admin_reply") && <p className="rounded-lg bg-primary-soft px-2 py-1 text-xs">پاسخ: {str(r, "admin_reply")}</p>}
      </div>
    ),
  },
  { key: "product", label: "محصول", render: (r) => <span className="line-clamp-2 max-w-48 text-xs">{str(record(r, "product"), "title")}</span> },
  {
    key: "user", label: "کاربر",
    render: (r) => (
      <span className="flex flex-col text-xs">
        <span dir="ltr" className="text-start font-mono">{str(record(r, "user"), "mobile")}</span>
        {bool(r, "is_verified_purchase") && <span className="inline-flex items-center gap-1 text-success"><BadgeCheck className="size-3.5" aria-hidden />خریدار</span>}
      </span>
    ),
  },
  { key: "helpful_count", label: "مفید" },
  { key: "created_at", label: "تاریخ", render: (r) => <span className="text-xs">{formatDateTime(str(r, "created_at"))}</span> },
  { key: "status", label: "وضعیت", render: statusBadge },
];

export function ReviewsAdminScreen() {
  return (
    <ModerationQueue
      title="دیدگاه و امتیاز محصولات" endpoint="community/reviews/" columns={columns}
      description="دیدگاه‌ها پس از تأیید شما در صفحه‌ی محصول نمایش داده می‌شوند و در امتیاز میانگین حساب می‌شوند. می‌توانید به دیدگاه‌ها پاسخ عمومی بدهید."
      rowActions={(row, reload) => <ReplyAction row={row} onChanged={reload} />}
    />
  );
}
