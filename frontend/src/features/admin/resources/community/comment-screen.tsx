"use client";

import { Reply, Store } from "lucide-react";
import { useState } from "react";

import type { Column } from "@/features/admin/components/ui/data-table";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { bool, record, str } from "@/features/admin/lib/row";
import { ModerationQueue, statusBadge } from "@/features/admin/resources/community/moderation-queue";
import { TextActionModal } from "@/features/admin/resources/community/text-action-modal";
import { formatDateTime } from "@/lib/format";

function ReplyAction({ row, onChanged }: { row: Row; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs text-primary-ink hover:bg-primary-soft">
        <Reply className="size-4" aria-hidden />پاسخ
      </button>
      <TextActionModal
        open={open} onClose={() => setOpen(false)} title="پاسخ عمومی به دیدگاه" label="متن پاسخ" submitLabel="ثبت پاسخ" maxLength={1500}
        onSubmit={async (body) => { const result = await adminAction("POST", `community/comments/${str(row, "id")}/reply/`, { body }); if (result.ok) onChanged(); return result.ok; }}
      />
    </>
  );
}

const columns: Column[] = [
  {
    key: "body", label: "دیدگاه", primary: true, className: "max-w-md min-w-64",
    render: (r) => (
      <p className="line-clamp-4 text-sm whitespace-pre-line">
        {bool(r, "is_staff") && <Store className="me-1 inline size-4 text-primary-ink" aria-label="پاسخ تیم" />}
        {str(r, "body")}
      </p>
    ),
  },
  { key: "article", label: "مقاله", render: (r) => <span className="line-clamp-2 max-w-48 text-xs">{str(record(r, "article"), "title")}</span> },
  { key: "user", label: "کاربر", render: (r) => <span dir="ltr" className="font-mono text-xs">{str(record(r, "user"), "mobile")}</span> },
  { key: "parent", label: "نوع", render: (r) => (r.parent ? "پاسخ" : "دیدگاه") },
  { key: "created_at", label: "تاریخ", render: (r) => <span className="text-xs">{formatDateTime(str(r, "created_at"))}</span> },
  { key: "status", label: "وضعیت", render: statusBadge },
];

export function CommentsAdminScreen() {
  return (
    <ModerationQueue
      title="دیدگاه‌های مقالات" endpoint="community/comments/" columns={columns}
      description="دیدگاه خوانندگان زیر مقالات؛ پس از تأیید منتشر می‌شود. پاسخ تیم هوم‌پلاس بلافاصله منتشر می‌شود."
      rowActions={(row, reload) => <ReplyAction row={row} onChanged={reload} />}
    />
  );
}
