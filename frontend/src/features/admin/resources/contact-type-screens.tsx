"use client";

import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import type { Column } from "@/features/admin/components/ui/data-table";
import { TypeCell } from "@/features/admin/resources/contact-screen";
import type { FieldDef } from "@/features/admin/lib/fields";
import type { Row } from "@/features/admin/lib/api";
import { bool, str } from "@/features/admin/lib/row";

const status = (row: Row) => <ToneBadge tone={bool(row, "is_active") ? "success" : "neutral"}>{bool(row, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge>;

const valueTypes = [
  { value: "handle", label: "شناسه‌ی کاربری یا لینک (تلگرام، ایتا، ...)" },
  { value: "number", label: "شماره‌ی موبایل حساب پیام‌رسان (واتس‌اپ، ...)" },
  { value: "phone", label: "شماره تلفن" },
  { value: "email", label: "ایمیل" },
  { value: "url", label: "لینک کامل" },
];
const actions = [
  { value: "call", label: "تماس تلفنی" }, { value: "sms", label: "پیامک" }, { value: "mail", label: "ایمیل" },
  { value: "chat", label: "گفتگو" }, { value: "visit", label: "مشاهده صفحه" }, { value: "none", label: "بدون دکمه" },
];

export function ContactTypesScreen() {
  const fields: FieldDef[] = [
    { name: "name", label: "نام (فارسی)", kind: "text", required: true },
    { name: "key", label: "شناسه‌ی لاتین", kind: "text", required: true, ltr: true, hint: "فقط حروف انگلیسی کوچک، عدد و خط تیره؛ مثلاً eitaa" },
    { name: "group", label: "گروه", kind: "select", required: true, optionsFrom: { path: "content/contact-groups/", labelKey: "title" } },
    { name: "logo", label: "لوگو (SVG، PNG یا WebP؛ حداکثر ۳۰۰ کیلوبایت)", kind: "image", span: 2, hint: "بهتر است مربع و گردگوشه باشد." },
    { name: "value_type", label: "نوع مقدار", kind: "select", required: true, options: valueTypes },
    { name: "action", label: "نوع دکمه", kind: "select", required: true, options: actions, hint: "نوع تماس، پیامک و ایمیل در دکمه‌های بالای صفحه هم نمایش داده می‌شود." },
    { name: "link_template", label: "قالب لینک", kind: "text", ltr: true, span: 2, hint: "مثلاً https://t.me/{value} — متغیرها: {value} مقدار واردشده، {digits} شماره‌ی خالی، {number} شماره‌ی بین‌المللی بدون +. خالی = لینک ندارد." },
    { name: "action_label", label: "متن دکمه", kind: "text", hint: "مثلاً «شروع گفتگو»" },
    { name: "sort_order", label: "ترتیب", kind: "number" },
    { name: "is_active", label: "فعال", kind: "checkbox" },
  ];
  const columns: Column[] = [
    { key: "name", label: "نوع", render: (row) => <TypeCell row={row} logoKey="logo" nameKey="name" /> },
    { key: "key", label: "شناسه", className: "font-mono text-xs" },
    { key: "group_title", label: "گروه" },
    { key: "link_template", label: "قالب لینک", render: (row) => <span dir="ltr" className="text-xs text-fg-muted">{str(row, "link_template") || "—"}</span> },
    { key: "is_active", label: "وضعیت", render: status },
  ];
  return <ResourceCrud title="انواع راه‌های ارتباطی" description="هر پیام‌رسان، شبکه‌ی اجتماعی یا راه تماس با لوگو، گروه و قالب لینک خودش. نوع تازه (مثلاً یک پیام‌رسان جدید) را همین‌جا اضافه کنید." endpoint="content/contact-channel-types/" columns={columns} fields={fields} wide />;
}

export function ContactGroupsScreen() {
  const fields: FieldDef[] = [
    { name: "title", label: "عنوان بخش", kind: "text", required: true },
    { name: "description", label: "توضیح کوتاه زیر عنوان", kind: "text", span: 2 },
    { name: "sort_order", label: "ترتیب", kind: "number" },
    { name: "is_active", label: "فعال", kind: "checkbox" },
  ];
  const columns: Column[] = [
    { key: "title", label: "عنوان" }, { key: "description", label: "توضیح", className: "text-fg-muted" },
    { key: "sort_order", label: "ترتیب" }, { key: "is_active", label: "وضعیت", render: status },
  ];
  return <ResourceCrud title="گروه‌های صفحه‌ی ارتباط با ما" description="بخش‌هایی که راه‌های ارتباطی زیر آن‌ها دسته‌بندی می‌شوند (مثل تماس مستقیم یا پیام‌رسان‌های ایرانی)." endpoint="content/contact-groups/" columns={columns} fields={fields} />;
}
