"use client";

import { Card } from "@/features/admin/components/ui/card";
import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import type { Column } from "@/features/admin/components/ui/data-table";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import type { FieldDef } from "@/features/admin/lib/fields";
import { bool, str } from "@/features/admin/lib/row";
import { useAdminRow } from "@/features/admin/lib/use-admin-row";

const policyFields: FieldDef[] = [
  { name: "is_enabled", label: "پذیرش درخواست مرجوعی فعال باشد", kind: "checkbox", span: 2, hint: "با خاموش کردن، مشتریان نمی‌توانند درخواست تازه ثبت کنند (درخواست‌های جاری ادامه پیدا می‌کنند)." },
  { name: "window_days", label: "مهلت مرجوعی (روز پس از تحویل)", kind: "number", required: true, hint: "بین ۱ تا ۹۰ روز" },
  { name: "refund_shipping_on_store_fault", label: "بازگرداندن هزینه‌ی ارسال در کوتاهی فروشگاه", kind: "checkbox", hint: "فقط وقتی کل سفارش به دلیلی از نوع «کوتاهی فروشگاه» مرجوع شود." },
  { name: "terms", label: "شرایط مرجوعی (هر خط یک بند)", kind: "textarea", span: 2, hint: "در صفحه‌ی شرایط مرجوعی و فرم درخواست به مشتری نشان داده می‌شود." },
  { name: "instructions", label: "راهنمای ارسال کالا به فروشگاه", kind: "textarea", span: 2, hint: "نشانی انبار و نحوه‌ی بسته‌بندی؛ بعد از تأیید درخواست به مشتری نشان داده می‌شود." },
];

const reasonFields: FieldDef[] = [
  { name: "title", label: "عنوان دلیل", kind: "text", required: true, span: 2 },
  { name: "fault", label: "مقصر", kind: "select", required: true, options: [{ value: "customer", label: "انتخاب مشتری" }, { value: "store", label: "کوتاهی فروشگاه" }], hint: "کوتاهی فروشگاه شرط بازگرداندن هزینه‌ی ارسال است." },
  { name: "sort_order", label: "ترتیب نمایش", kind: "number" },
  { name: "requires_photo", label: "ارسال تصویر الزامی باشد", kind: "checkbox" },
  { name: "is_active", label: "فعال", kind: "checkbox" },
];

const reasonColumns: Column[] = [
  { key: "title", label: "دلیل" },
  { key: "fault", label: "مقصر", render: (r) => <ToneBadge tone={str(r, "fault") === "store" ? "warning" : "neutral"}>{str(r, "fault") === "store" ? "فروشگاه" : "مشتری"}</ToneBadge> },
  { key: "requires_photo", label: "تصویر", render: (r) => (bool(r, "requires_photo") ? "الزامی" : "—") },
  { key: "is_active", label: "وضعیت", render: (r) => <ToneBadge tone={bool(r, "is_active") ? "success" : "neutral"}>{bool(r, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge> },
];

function PolicyCard() {
  const { data } = useAdminRow("returns/policy/");
  return (
    <Card title="قوانین مرجوعی">
      {data ? <ResourceForm fields={policyFields} endpoint="returns/policy/" row={null} defaults={data} submit={{ method: "PUT", path: "returns/policy/" }} onSaved={() => undefined} /> : <p className="text-sm text-fg-muted">در حال بارگذاری...</p>}
    </Card>
  );
}

/** Return rules and the list of reasons customers can pick. */
export function ReturnSettingsScreen() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="تنظیمات مرجوعی" description="مهلت، شرایط و دلایلی که مشتری هنگام ثبت درخواست می‌بیند." />
      <PolicyCard />
      <ResourceCrud title="دلایل مرجوعی" endpoint="returns/reasons/" columns={reasonColumns} fields={reasonFields} />
    </div>
  );
}
