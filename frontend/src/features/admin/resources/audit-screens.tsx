"use client";

import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import type { Column } from "@/features/admin/components/ui/data-table";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { num, str } from "@/features/admin/lib/row";
import { formatDateTime } from "@/lib/format";

const METHOD_LABELS: Record<string, string> = { POST: "ایجاد / عملیات", PUT: "ویرایش", PATCH: "ویرایش", DELETE: "حذف" };

/** Read-only trail of every change made through the admin panel (who, what, when, result). */
export function AuditLogScreen() {
  const columns: Column[] = [
    { key: "created_at", label: "زمان", render: (r) => formatDateTime(str(r, "created_at")) },
    { key: "user_label", label: "کاربر", render: (r) => str(r, "user_label") || "—" },
    { key: "method", label: "نوع", render: (r) => METHOD_LABELS[str(r, "method")] ?? str(r, "method") },
    { key: "path", label: "مسیر", className: "max-w-72 truncate font-mono text-xs", render: (r) => <span dir="ltr">{str(r, "path")}</span> },
    {
      key: "status_code", label: "نتیجه",
      render: (r) => <ToneBadge tone={num(r, "status_code") < 400 ? "success" : "danger"}>{num(r, "status_code") < 400 ? "موفق" : "ناموفق"}</ToneBadge>,
    },
    { key: "ip", label: "IP", className: "font-mono text-xs" },
  ];
  return (
    <ResourceCrud
      title="گزارش فعالیت مدیران"
      description="هر تغییری که از پنل مدیریت انجام می‌شود (ایجاد، ویرایش، حذف و ورود) اینجا ثبت می‌شود. محتوای فرم‌ها ذخیره نمی‌شود."
      endpoint="audit/actions/"
      columns={columns}
      fields={[]}
      readOnly
    />
  );
}
