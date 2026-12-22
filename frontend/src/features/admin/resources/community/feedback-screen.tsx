"use client";

import { Download } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { Column } from "@/features/admin/components/ui/data-table";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge, type Tone } from "@/features/admin/components/ui/tone-badge";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import { downloadUrl, type Row } from "@/features/admin/lib/api";
import { useListParam } from "@/features/admin/lib/list-url";
import { str } from "@/features/admin/lib/row";
import { FeedbackDetailModal } from "@/features/admin/resources/community/feedback-detail-modal";
import { feedbackKinds, feedbackTopics } from "@/features/feedback/schemas";
import { formatDateTime } from "@/lib/format";

export const feedbackStatusOptions = [
  { value: "new", label: "جدید" }, { value: "reviewing", label: "در حال بررسی" },
  { value: "resolved", label: "بررسی‌شده" }, { value: "archived", label: "بایگانی" },
];
const tones: Record<string, Tone> = { new: "warning", reviewing: "primary", resolved: "success", archived: "neutral" };

const columns: Column[] = [
  { key: "code", label: "کد", className: "font-mono text-xs" },
  { key: "kind_label", label: "نوع" },
  { key: "topic_label", label: "موضوع" },
  { key: "message", label: "پیام", className: "max-w-sm", render: (r) => <p className="line-clamp-2 text-sm">{str(r, "message")}</p> },
  { key: "mobile", label: "موبایل", className: "font-mono text-xs" },
  { key: "created_at", label: "تاریخ", render: (r) => <span className="text-xs">{formatDateTime(str(r, "created_at"))}</span> },
  { key: "status", label: "وضعیت", render: (r) => <ToneBadge tone={tones[str(r, "status")] ?? "neutral"}>{str(r, "status_label")}</ToneBadge> },
];

export function FeedbackAdminScreen() {
  const [status, setStatus] = useListParam("status");
  const [kind, setKind] = useListParam("kind");
  const [topic, setTopic] = useListParam("topic");
  const [open, setOpen] = useState<Row | null>(null);
  const [version, setVersion] = useState(0);
  const params = { status: status || undefined, kind: kind || undefined, topic: topic || undefined, v: String(version) };
  return (
    <div>
      <PageHeader
        title="انتقادات و پیشنهادات" description="پیام‌های مشتریان و بازدیدکنندگان؛ وضعیت، یادداشت داخلی و پاسخ عمومی را ثبت کنید."
        actions={<a href={downloadUrl("community/feedback/export/", params)}><Button variant="soft"><Download className="size-4" aria-hidden />خروجی CSV</Button></a>}
      />
      <ResourceList
        endpoint="community/feedback/" columns={columns} params={params} searchable onRowClick={setOpen}
        filters={<>
          <FilterSelect label="وضعیت" value={status} options={feedbackStatusOptions} onChange={setStatus} />
          <FilterSelect label="نوع" value={kind} options={[...feedbackKinds]} onChange={setKind} />
          <FilterSelect label="موضوع" value={topic} options={[...feedbackTopics]} onChange={setTopic} />
        </>}
      />
      <FeedbackDetailModal row={open} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); setVersion((v) => v + 1); }} />
    </div>
  );
}
