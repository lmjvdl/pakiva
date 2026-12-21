"use client";

import { ConfirmButton } from "@/features/admin/components/ui/confirm-button";
import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import type { Column } from "@/features/admin/components/ui/data-table";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { adminAction } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";
import { bool, num, str } from "@/features/admin/lib/row";
import { formatDateTime, formatNumber, formatToman } from "@/lib/format";

const active = (row: Parameters<typeof bool>[0]) => (
  <ToneBadge tone={bool(row, "is_active") ? "success" : "neutral"}>{bool(row, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge>
);
const dateOrDash = (key: string) => (row: Parameters<typeof str>[0]) => (str(row, key) ? formatDateTime(str(row, key)) : "—");

const discountKinds = [{ value: "percent", label: "درصدی" }, { value: "fixed", label: "مبلغ ثابت (تومان)" }];
const audiences = [
  { value: "all", label: "همه‌ی مشتریان دارای رضایت" }, { value: "buyers", label: "مشتریانی که قبلاً خرید کرده‌اند" },
  { value: "non_buyers", label: "مشتریانی که هنوز خرید نکرده‌اند" },
];
const campaignStatus: Record<string, { label: string; tone: "neutral" | "success" | "warning" }> = {
  draft: { label: "پیش‌نویس", tone: "neutral" }, sending: { label: "در حال ارسال", tone: "warning" }, sent: { label: "ارسال‌شده", tone: "success" },
};

export function DiscountCodesScreen() {
  const fields: FieldDef[] = [
    { name: "code", label: "کد", kind: "text", required: true, ltr: true, hint: "حروف انگلیسی و عدد؛ مشتری با هر حالتی از حروف می‌تواند وارد کند" },
    { name: "title", label: "عنوان داخلی", kind: "text" },
    { name: "kind", label: "نوع تخفیف", kind: "select", required: true, options: discountKinds },
    { name: "value", label: "مقدار", kind: "number", stepper: false, required: true, hint: "درصد (۱ تا ۱۰۰) یا مبلغ به تومان" },
    { name: "max_discount", label: "سقف تخفیف درصدی (تومان)", kind: "price", hint: "۰ یعنی بدون سقف" },
    { name: "min_order_amount", label: "حداقل مبلغ سفارش (تومان)", kind: "price" },
    { name: "usage_limit", label: "تعداد کل استفاده", kind: "number", hint: "۰ یعنی نامحدود" },
    { name: "per_user_limit", label: "تعداد استفاده‌ی هر مشتری", kind: "number", hint: "۰ یعنی نامحدود" },
    { name: "starts_at", label: "شروع اعتبار", kind: "datetime" },
    { name: "expires_at", label: "پایان اعتبار", kind: "datetime" },
    { name: "is_active", label: "فعال", kind: "checkbox" },
  ];
  const columns: Column[] = [
    { key: "code", label: "کد", className: "font-mono text-xs" }, { key: "title", label: "عنوان" },
    { key: "value", label: "مقدار", render: (r) => (str(r, "kind") === "percent" ? `${formatNumber(num(r, "value"))}٪` : formatToman(num(r, "value"))) },
    { key: "used_count", label: "استفاده", render: (r) => `${formatNumber(num(r, "used_count"))}${num(r, "usage_limit") ? ` از ${formatNumber(num(r, "usage_limit"))}` : ""}` },
    { key: "expires_at", label: "پایان", render: dateOrDash("expires_at") }, { key: "is_active", label: "وضعیت", render: active },
  ];
  return <ResourceCrud title="کدهای تخفیف" endpoint="marketing/discount-codes/" columns={columns} fields={fields} searchable />;
}

export function SmsCampaignsScreen() {
  const fields: FieldDef[] = [
    { name: "title", label: "عنوان داخلی", kind: "text", required: true },
    { name: "audience", label: "مخاطبان", kind: "select", required: true, options: audiences },
    { name: "body", label: "متن پیامک", kind: "textarea", required: true, span: 2, hint: "لینک لغو دریافت به‌صورت خودکار به انتهای پیامک هر مشتری اضافه می‌شود. کد تخفیف را در متن بنویسید." },
  ];
  const columns: Column[] = [
    { key: "title", label: "عنوان" }, { key: "audience", label: "مخاطبان", render: (r) => audiences.find((a) => a.value === str(r, "audience"))?.label ?? "—" },
    { key: "recipients_count", label: "گیرندگان", render: (r) => formatNumber(num(r, "recipients_count")) },
    { key: "status", label: "وضعیت", render: (r) => <ToneBadge tone={campaignStatus[str(r, "status")]?.tone ?? "neutral"}>{campaignStatus[str(r, "status")]?.label ?? "—"}</ToneBadge> },
    { key: "sent_at", label: "زمان ارسال", render: dateOrDash("sent_at") },
  ];
  const send = (row: Parameters<typeof str>[0], reload: () => void) =>
    str(row, "status") === "draft" ? (
      <ConfirmButton
        label="ارسال" title="ارسال کمپین" message="پیامک برای همه‌ی مشتریانی که رضایت داده‌اند ارسال می‌شود و قابل بازگشت نیست. ادامه می‌دهید؟"
        className="rounded-lg px-2 py-1 text-xs text-primary-ink hover:bg-primary-soft"
        onConfirm={async () => {
          const result = await adminAction("POST", `marketing/sms-campaigns/${num(row, "id")}/send/`);
          if (result.ok) reload();
        }}
      />
    ) : null;
  return (
    <ResourceCrud
      title="کمپین‌های پیامکی" description="فقط برای مشتریانی ارسال می‌شود که دریافت پیامک تبلیغاتی را از پروفایل خود فعال کرده‌اند."
      endpoint="marketing/sms-campaigns/" columns={columns} fields={fields} extraActions={send}
    />
  );
}
