"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import { Card } from "@/features/admin/components/ui/card";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import type { Column } from "@/features/admin/components/ui/data-table";
import { adminAction, adminGet, type Row } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";
import { bool, str } from "@/features/admin/lib/row";
import { useServerErrors } from "@/features/admin/lib/use-server-errors";
import { ChannelIcon } from "@/features/contact/components/channel-icon";

interface PageField { key: string; label: string; ltr?: boolean; multiline?: boolean; hint?: string }

const PAGE_FIELDS: PageField[] = [
  { key: "title", label: "عنوان صفحه" },
  { key: "working_hours", label: "ساعات پاسخگویی", hint: "مثلاً شنبه تا چهارشنبه، ۹ تا ۱۷" },
  { key: "intro", label: "متن معرفی (برای سئو هم استفاده می‌شود)", multiline: true },
  { key: "address", label: "نشانی", multiline: true },
  { key: "postal_code", label: "کد پستی", ltr: true },
  { key: "map_url", label: "لینک مسیریابی (نشان، بلد، گوگل‌مپ و ...)", ltr: true },
  { key: "latitude", label: "عرض جغرافیایی", ltr: true },
  { key: "longitude", label: "طول جغرافیایی", ltr: true },
];
const FIELD_NAMES = PAGE_FIELDS.map((field) => field.key);
const INPUT = "w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary";

function PageSettingsCard() {
  const [values, setValues] = useState<Record<string, string> | null>(null);
  const serverErrors = useServerErrors(FIELD_NAMES);
  useEffect(() => {
    let active = true;
    void adminGet("content/contact/").then((r) => {
      if (active && r.ok) setValues(Object.fromEntries(FIELD_NAMES.map((name) => [name, str(r.data, name)])));
    });
    return () => {
      active = false;
    };
  }, []);
  if (!values) return null;
  const save = async () => {
    const payload = Object.fromEntries(FIELD_NAMES.map((name) => [name, values[name] === "" && name.endsWith("itude") ? null : values[name]]));
    serverErrors.capture(await adminAction("PUT", "content/contact/", payload));
  };
  return (
    <Card title="متن‌ها و نشانی" className="mb-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {PAGE_FIELDS.map((field) => (
          <div key={field.key} className={field.multiline ? "sm:col-span-2" : undefined}>
            <label htmlFor={`contact-${field.key}`} className="mb-1 block text-xs text-fg-muted">{field.label}</label>
            {field.multiline ? (
              <textarea id={`contact-${field.key}`} rows={3} value={values[field.key] ?? ""} className={INPUT}
                onChange={(event) => { setValues({ ...values, [field.key]: event.target.value }); serverErrors.clear(field.key); }} />
            ) : (
              <input id={`contact-${field.key}`} dir={field.ltr ? "ltr" : undefined} value={values[field.key] ?? ""} className={INPUT}
                onChange={(event) => { setValues({ ...values, [field.key]: event.target.value }); serverErrors.clear(field.key); }} />
            )}
            {field.hint && <p className="mt-1 text-xs text-fg-muted">{field.hint}</p>}
            <FieldError message={serverErrors.of(field.key)} />
          </div>
        ))}
        <div className="flex justify-end sm:col-span-2"><Button onClick={() => void save()}>ذخیره</Button></div>
      </div>
    </Card>
  );
}

const fields: FieldDef[] = [
  { name: "type", label: "نوع راه ارتباطی", kind: "select", required: true, optionsFrom: { path: "content/contact-channel-types/", labelKey: "name" }, hint: "نوع‌ها (ایتا، تلگرام، ...) را در «انواع راه‌های ارتباطی» مدیریت می‌کنید." },
  { name: "value", label: "شماره، شناسه یا لینک", kind: "text", required: true, ltr: true, hint: "شماره تلفن، ایمیل، شناسه‌ی کاربری (مثل @homeplus) یا لینک کامل https" },
  { name: "label", label: "عنوان توضیحی (اختیاری)", kind: "text", hint: "مثلاً «پشتیبانی» یا «فروش»" },
  { name: "description", label: "توضیحات (اختیاری)", kind: "textarea", span: 2, hint: "یک جمله‌ی کوتاه برای مشتری؛ مثلاً «برای پیگیری سفارش و مشاوره‌ی خرید، ساعت ۹ تا ۱۷»" },
  { name: "sort_order", label: "ترتیب", kind: "number" },
  { name: "is_active", label: "فعال", kind: "checkbox" },
];

/** Table cell showing a channel type's logo next to its name. */
export function TypeCell({ row, logoKey, nameKey }: { row: Row; logoKey: string; nameKey: string }) {
  return <span className="flex items-center gap-2"><ChannelIcon logo={str(row, logoKey)} className="size-7" />{str(row, nameKey)}</span>;
}

const columns: Column[] = [
  { key: "type", label: "نوع", render: (row) => <TypeCell row={row} logoKey="type_logo" nameKey="type_name" /> },
  { key: "value", label: "مقدار", className: "text-fg-muted" },
  { key: "label", label: "عنوان" },
  { key: "description", label: "توضیحات", className: "max-w-64 truncate text-fg-muted" },
  { key: "sort_order", label: "ترتیب" },
  { key: "is_active", label: "وضعیت", render: (row) => <ToneBadge tone={bool(row, "is_active") ? "success" : "neutral"}>{bool(row, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge> },
];

export function ContactScreen() {
  return (
    <ResourceCrud
      title="صفحه‌ی ارتباط با ما"
      description="متن‌ها، نشانی و راه‌های ارتباطی که در صفحه‌ی /contact نمایش داده می‌شود. لوگو، گروه و قالب لینک هر نوع در «انواع راه‌های ارتباطی» تنظیم می‌شود."
      endpoint="content/contact-channels/" columns={columns} fields={fields} header={<PageSettingsCard />}
    />
  );
}
