"use client";

import { useState } from "react";

import type { Column } from "@/features/admin/components/ui/data-table";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { num, record, str } from "@/features/admin/lib/row";
import { ModerationQueue, statusBadge } from "@/features/admin/resources/community/moderation-queue";
import { QuestionDetailModal } from "@/features/admin/resources/community/question-detail-modal";
import { formatDateTime, formatNumber } from "@/lib/format";

const columns: Column[] = [
  { key: "body", label: "پرسش", primary: true, className: "max-w-md min-w-64", render: (r) => <p className="line-clamp-3 text-sm whitespace-pre-line">{str(r, "body")}</p> },
  { key: "product", label: "محصول", render: (r) => <span className="line-clamp-2 max-w-48 text-xs">{str(record(r, "product"), "title")}</span> },
  { key: "user", label: "کاربر", render: (r) => <span dir="ltr" className="font-mono text-xs">{str(record(r, "user"), "mobile")}</span> },
  {
    key: "answers_total", label: "پاسخ‌ها",
    render: (r) => (
      <span className="flex items-center gap-1.5 text-xs">
        {formatNumber(num(r, "answers_total"))}
        {num(r, "pending_answers") > 0 && <ToneBadge tone="warning">{formatNumber(num(r, "pending_answers"))} در انتظار</ToneBadge>}
      </span>
    ),
  },
  { key: "created_at", label: "تاریخ", render: (r) => <span className="text-xs">{formatDateTime(str(r, "created_at"))}</span> },
  { key: "status", label: "وضعیت", render: statusBadge },
];

export function QuestionsAdminScreen() {
  const [open, setOpen] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  return (
    <>
      <ModerationQueue
        title="پرسش و پاسخ محصولات" endpoint="community/questions/" columns={columns} refreshKey={version}
        description="روی هر پرسش بزنید تا پاسخ‌ها را مدیریت کنید یا پاسخ رسمی فروشگاه را ثبت کنید. پاسخ رسمی، پرسش را هم منتشر می‌کند."
        onRowClick={(row) => setOpen(str(row, "id"))}
      />
      <QuestionDetailModal questionId={open} onClose={() => setOpen(null)} onChanged={() => setVersion((v) => v + 1)} />
    </>
  );
}
