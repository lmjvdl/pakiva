"use client";

import { BarChart3, Download, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/features/admin/components/ui/confirm-button";
import { DataTable, type Column } from "@/features/admin/components/ui/data-table";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge, type Tone } from "@/features/admin/components/ui/tone-badge";
import { adminAction, adminGet, adminGetAny, downloadUrl, type Row } from "@/features/admin/lib/api";
import { useAdminList } from "@/features/admin/lib/use-admin-list";
import { num, str } from "@/features/admin/lib/row";
import { SurveyResultsView } from "@/features/surveys/components/survey-results-view";
import { surveyResultsSchema, type SurveyResults } from "@/features/surveys/schemas";
import { formatDateTime, formatNumber } from "@/lib/format";

const states: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "پیش‌نویس", tone: "neutral" }, scheduled: { label: "زمان‌بندی‌شده", tone: "primary" },
  open: { label: "در حال برگزاری", tone: "success" }, ended: { label: "پایان‌یافته", tone: "warning" },
};
const rowLink = "inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs text-primary-ink hover:bg-primary-soft";

export function SurveysAdminScreen() {
  const { rows, loading, reload } = useAdminList("community/surveys/", {});
  const columns: Column[] = [
    { key: "title", label: "عنوان", primary: true },
    { key: "state", label: "وضعیت", render: (r) => <ToneBadge tone={states[str(r, "state")]?.tone ?? "neutral"}>{states[str(r, "state")]?.label ?? str(r, "state")}</ToneBadge> },
    { key: "questions_total", label: "سؤال‌ها", render: (r) => formatNumber(num(r, "questions_total")) },
    { key: "responses_total", label: "شرکت‌کننده", render: (r) => formatNumber(num(r, "responses_total")) },
    { key: "ends_at", label: "پایان", render: (r) => (str(r, "ends_at") ? formatDateTime(str(r, "ends_at")) : "—") },
  ];
  return (
    <div>
      <PageHeader title="نظرسنجی‌ها" description="نظرسنجی بسازید، منتشر کنید و نتایج را ببینید. هر کاربر فقط یک‌بار شرکت می‌کند."
        actions={<Link href="/admin/surveys/new"><Button><Plus className="size-4" aria-hidden />نظرسنجی جدید</Button></Link>} />
      <DataTable columns={columns} rows={rows} loading={loading} actions={(row) => (
        <div className="flex flex-wrap items-center gap-1">
          <Link href={`/admin/surveys/${str(row, "id")}/results`} className={rowLink}><BarChart3 className="size-4" aria-hidden />نتایج</Link>
          <Link href={`/admin/surveys/${str(row, "id")}`} className={rowLink}><Pencil className="size-4" aria-hidden />ویرایش</Link>
          <a href={downloadUrl(`community/surveys/${str(row, "id")}/export/`, {})} className={rowLink}><Download className="size-4" aria-hidden />CSV</a>
          <ConfirmButton label="حذف" title="حذف نظرسنجی" message="نظرسنجی و همه‌ی پاسخ‌های آن حذف می‌شود. آیا مطمئن هستید؟"
            onConfirm={async () => { const result = await adminAction("DELETE", `community/surveys/${str(row, "id")}/`); if (result.ok) reload(); }} />
        </div>
      )} />
    </div>
  );
}

export function SurveyResultsScreen({ id }: { id: string }) {
  const [survey, setSurvey] = useState<Row | null>(null);
  const [results, setResults] = useState<SurveyResults | null>(null);
  useEffect(() => {
    let active = true;
    void adminGet(`community/surveys/${id}/`).then((r) => active && r.ok && setSurvey(r.data));
    void adminGetAny(`community/surveys/${id}/results/`, surveyResultsSchema).then((r) => active && r.ok && setResults(r.data));
    return () => { active = false; };
  }, [id]);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={survey ? `نتایج: ${str(survey, "title")}` : "نتایج نظرسنجی"} actions={<a href={downloadUrl(`community/surveys/${id}/export/`, {})}><Button variant="soft"><Download className="size-4" aria-hidden />خروجی CSV</Button></a>} />
      {results ? <SurveyResultsView results={results} /> : <p className="text-sm text-fg-muted">در حال بارگذاری...</p>}
    </div>
  );
}
