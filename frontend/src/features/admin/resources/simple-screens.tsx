"use client";

import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import type { Column } from "@/features/admin/components/ui/data-table";
import { useListParam } from "@/features/admin/lib/list-url";
import { bool, num, str } from "@/features/admin/lib/row";
import type { FieldDef } from "@/features/admin/lib/fields";
import { formatDateTime, formatNumber, formatToman } from "@/lib/format";
import { adminAction, adminGet, type Row } from "@/features/admin/lib/api";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/ui/media-image";
import { ColorDot } from "@/components/ui/color-dot";
import { GatewayLogo } from "@/features/checkout/components/gateway-logo";
import { LocationSelect } from "@/features/geo/components/location-select";
import { Card } from "@/features/admin/components/ui/card";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { Modal } from "@/features/admin/components/ui/modal";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { useServerErrors } from "@/features/admin/lib/use-server-errors";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { notify } from "@/lib/api/client";

const active = (row: Row) => <ToneBadge tone={bool(row, "is_active") ? "success" : "neutral"}>{bool(row, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge>;
const dateCell = (key: string) => (row: Row) => (str(row, key) ? formatDateTime(str(row, key)) : "—");

const providerKinds = [
  { value: "console", label: "کنسول (آزمایشی)" }, { value: "kavenegar", label: "کاوه‌نگار" }, { value: "melipayamak", label: "ملی‌پیامک" },
  { value: "ippanel", label: "آی‌پی‌پنل" },
];
const gatewayKinds = [
  { value: "zarinpal", label: "زرین‌پال" }, { value: "zibal", label: "زیبال" }, { value: "digipay", label: "دیجی‌پی (اعتباری و اقساطی)" }, { value: "salampay", label: "سلام‌پی" }, { value: "fake", label: "درگاه آزمایشی (فقط توسعه)" },
];
const shippingKinds = [{ value: "fixed", label: "نرخ ثابت / وزنی" }, { value: "http_json", label: "وب‌سرویس (اداره پست و ...)" }, { value: "postex", label: "پستکس (پست، چاپار، دکاپست و ...)" }, { value: "pickup", label: "تحویل حضوری از فروشگاه" }, { value: "freight", label: "باربری (هماهنگی تلفنی، فقط کالاهای خاص)" }];
const postexCollectionTypes = [
  { value: "courier_drop_off", label: "تحویل حضوری به شرکت پستی" }, { value: "postex_drop_off", label: "تحویل حضوری به پستکس" },
];

export function BrandsScreen() {
  const fields: FieldDef[] = [
    { name: "name", label: "نام برند", kind: "text", required: true },
    { name: "english_name", label: "نام انگلیسی", kind: "text", ltr: true },
    { name: "slug", label: "نامک (slug)", kind: "text", required: true, ltr: true },
    { name: "icon", label: "لوگوی برند", kind: "image", hint: "تصویر لوگو را انتخاب کنید (PNG، JPG یا WebP)؛ خودکار به WebP تبدیل می‌شود." },
    { name: "sort_order", label: "ترتیب نمایش", kind: "number" },
    { name: "is_active", label: "فعال", kind: "checkbox" },
    { name: "description", label: "توضیحات", kind: "textarea", span: 2 },
    { name: "meta_title", label: "عنوان سئو", kind: "text", span: 2 },
    { name: "meta_description", label: "توضیحات سئو", kind: "textarea", span: 2 },
  ];
  const columns: Column[] = [
    { key: "icon", label: "لوگو", render: (r) => <span className="relative block size-10 overflow-hidden rounded-lg border border-border bg-surface-sunken"><MediaImage src={str(r, "icon") || null} alt="" sizes="40px" fit="contain" /></span> },
    { key: "name", label: "برند" }, { key: "slug", label: "نامک", className: "text-fg-muted" },
    { key: "sort_order", label: "ترتیب" }, { key: "is_active", label: "وضعیت", render: active },
  ];
  return <ResourceCrud title="برندها" description="برندها در اسلایدر داشبورد و فیلتر محصولات نمایش داده می‌شوند." endpoint="catalog/brands/" columns={columns} fields={fields} searchable />;
}

export function ColorsScreen() {
  const fields: FieldDef[] = [
    { name: "name", label: "نام رنگ", kind: "text", required: true },
    { name: "hex_code", label: "کد رنگ", kind: "color", required: true, hint: "رنگ نمایشی دایره‌ی رنگ در فروشگاه" },
    { name: "sort_order", label: "ترتیب نمایش", kind: "number" },
    { name: "is_active", label: "فعال", kind: "checkbox" },
  ];
  const columns: Column[] = [
    { key: "hex_code", label: "نمونه", render: (r) => <ColorDot hex={str(r, "hex_code")} className="size-6" /> },
    { key: "name", label: "رنگ" }, { key: "hex_code_text", label: "کد", className: "font-mono text-xs", render: (r) => <span dir="ltr">{str(r, "hex_code")}</span> },
    { key: "sort_order", label: "ترتیب" }, { key: "is_active", label: "وضعیت", render: active },
  ];
  return <ResourceCrud title="رنگ‌ها" description="فهرست رنگ‌های اصلی که هنگام ثبت محصول می‌توانید برای آن انتخاب کنید و برای هر رنگ موجودی جدا بزنید." endpoint="catalog/colors/" columns={columns} fields={fields} searchable />;
}

export function OwnersScreen() {
  const fields: FieldDef[] = [
    { name: "name", label: "نام مالک", kind: "text", required: true },
    { name: "mobile", label: "موبایل", kind: "text", ltr: true },
    { name: "is_active", label: "فعال", kind: "checkbox" },
    { name: "note", label: "یادداشت", kind: "textarea", span: 2 },
  ];
  const columns: Column[] = [
    { key: "name", label: "مالک" }, { key: "mobile", label: "موبایل", className: "font-mono text-left [direction:ltr]" },
    { key: "is_active", label: "وضعیت", render: active },
  ];
  return <ResourceCrud title="مالکان" description="هر محصول به یک مالک تعلق دارد و فروش و سود هر مالک در گزارش‌ها نمایش داده می‌شود." endpoint="catalog/owners/" columns={columns} fields={fields} searchable />;
}

export function BannersScreen() {
  const fields: FieldDef[] = [
    { name: "title", label: "عنوان", kind: "text", required: true },
    { name: "subtitle", label: "زیرعنوان", kind: "text" },
    { name: "href", label: "لینک مقصد", kind: "text", required: true, ltr: true, hint: "مثلاً /amazing یا /category/cups" },
    { name: "tone", label: "رنگ پس‌زمینه (بدون تصویر)", kind: "select", required: true, options: [{ value: "primary", label: "رنگ اصلی" }, { value: "accent", label: "رنگ تأکیدی" }] },
    { name: "image", label: "تصویر بنر", kind: "image", span: 2 },
    { name: "sort_order", label: "ترتیب", kind: "number" },
    { name: "is_active", label: "فعال", kind: "checkbox" },
    { name: "starts_at", label: "شروع نمایش", kind: "datetime" },
    { name: "ends_at", label: "پایان نمایش", kind: "datetime" },
  ];
  const columns: Column[] = [
    { key: "title", label: "عنوان" }, { key: "href", label: "لینک", className: "text-fg-muted" },
    { key: "sort_order", label: "ترتیب" }, { key: "is_active", label: "وضعیت", render: active },
  ];
  return <ResourceCrud title="بنرهای صفحه اصلی" description="اسلایدهای بالای داشبورد؛ بدون بنر فعال، اسلایدهای پیش‌فرض نمایش داده می‌شود." endpoint="content/banners/" columns={columns} fields={fields} />;
}

export function HomeSectionsScreen() {
  const fields: FieldDef[] = [
    { name: "category", label: "دسته‌بندی", kind: "select", required: true, optionsFrom: { path: "catalog/categories/tree/", labelKey: "name", tree: true }, hint: "محصولات این دسته و زیرمجموعه‌هایش نمایش داده می‌شود." },
    { name: "title", label: "عنوان ردیف", kind: "text", hint: "خالی = نام دسته" },
    { name: "limit", label: "تعداد محصولات (۱ تا ۲۴)", kind: "number", required: true },
    { name: "sort_order", label: "ترتیب", kind: "number" },
    { name: "is_active", label: "فعال", kind: "checkbox" },
  ];
  const columns: Column[] = [
    { key: "category_name", label: "دسته" }, { key: "title", label: "عنوان ردیف" },
    { key: "limit", label: "تعداد", render: (r) => formatNumber(num(r, "limit")) },
    { key: "sort_order", label: "ترتیب" }, { key: "is_active", label: "وضعیت", render: active },
  ];
  return <ResourceCrud title="ردیف دسته‌ها در صفحه اصلی" description="زیر «پرفروش‌ترین‌ها» برای هر دسته‌ی انتخابی یک ردیف محصول نمایش داده می‌شود؛ ردیف بدون محصول نشان داده نمی‌شود." endpoint="content/home-sections/" columns={columns} fields={fields} />;
}

export function DepartmentsScreen() {
  const fields: FieldDef[] = [
    { name: "name", label: "نام دپارتمان", kind: "text", required: true },
    { name: "slug", label: "نامک", kind: "text", required: true, ltr: true },
    { name: "response_sla_hours", label: "مهلت پاسخ (ساعت)", kind: "number", required: true, hint: "برای محاسبه‌ی تیکت‌های خارج از SLA" },
    { name: "sort_order", label: "ترتیب", kind: "number" },
    { name: "is_active", label: "فعال", kind: "checkbox" },
    { name: "description", label: "توضیحات", kind: "text", span: 2 },
  ];
  const columns: Column[] = [
    { key: "name", label: "دپارتمان" }, { key: "response_sla_hours", label: "SLA (ساعت)", render: (r) => formatNumber(num(r, "response_sla_hours")) },
    { key: "is_active", label: "وضعیت", render: active },
  ];
  return <ResourceCrud title="دپارتمان‌های پشتیبانی" endpoint="support/departments/" columns={columns} fields={fields} />;
}

export function SmsProvidersScreen() {
  const fields: FieldDef[] = [
    { name: "title", label: "عنوان", kind: "text", required: true },
    { name: "kind", label: "ارائه‌دهنده", kind: "select", required: true, options: providerKinds },
    { name: "api_key", label: "کلید API", kind: "password", secret: true, ltr: true },
    { name: "username", label: "نام کاربری", kind: "text", ltr: true },
    { name: "password", label: "رمز عبور", kind: "password", secret: true },
    { name: "sender", label: "شماره/خط ارسال", kind: "text", ltr: true },
    { name: "is_active", label: "فعال", kind: "checkbox" },
    { name: "is_default", label: "ارائه‌دهنده‌ی پیش‌فرض", kind: "checkbox" },
  ];
  const columns: Column[] = [
    { key: "title", label: "عنوان" }, { key: "kind", label: "نوع" },
    { key: "is_default", label: "پیش‌فرض", render: (r) => (bool(r, "is_default") ? <ToneBadge tone="primary">پیش‌فرض</ToneBadge> : "—") },
    { key: "has_api_key", label: "کلید API", render: (r) => (bool(r, "has_api_key") ? "ثبت‌شده" : "—") },
    { key: "is_active", label: "وضعیت", render: active },
  ];
  const credit = (row: Row) =>
    str(row, "kind") === "ippanel" ? (
      <Button variant="soft" className="h-8 px-3" onClick={async () => {
        const result = await adminGet(`sms/providers/${num(row, "id")}/credit/`);
        notify(result);
        if (result.ok) toast.info(`اعتبار پنل: ${formatNumber(Number(result.data.credit))}`);
      }}>اعتبار</Button>
    ) : null;
  return (
    <ResourceCrud
      title="سرویس پیامک" description="کلیدها فقط نوشتنی‌اند و پس از ذخیره نمایش داده نمی‌شوند. برای آی‌پی‌پنل، کلید API و شماره خط ارسال را وارد کنید."
      endpoint="sms/providers/" columns={columns} fields={fields} extraActions={credit}
    />
  );
}

export function SmsAdminRecipientsScreen() {
  const fields: FieldDef[] = [
    { name: "title", label: "عنوان", kind: "text", required: true, hint: "مثلاً: مدیر فروشگاه" },
    { name: "mobile", label: "موبایل", kind: "text", required: true, ltr: true, hint: "09120000000" },
    { name: "is_active", label: "فعال", kind: "checkbox" },
  ];
  const columns: Column[] = [
    { key: "title", label: "عنوان" }, { key: "mobile", label: "موبایل", className: "font-mono text-left [direction:ltr]" },
    { key: "is_active", label: "وضعیت", render: active },
  ];
  return <ResourceCrud title="دریافت‌کنندگان پیامک مدیران" description="هشدارهای مدیریتی (تیکت جدید، سفارش، کمبود موجودی، خطاها) به این شماره‌ها پیامک می‌شود." endpoint="sms/admin-recipients/" columns={columns} fields={fields} />;
}

export function SmsTemplatesScreen() {
  const fields: FieldDef[] = [
    { name: "key", label: "کلید قالب", kind: "text", required: true, ltr: true, hint: "order_paid، order_shipped، ticket_reply" },
    { name: "title", label: "عنوان", kind: "text", required: true },
    { name: "audience", label: "گیرنده", kind: "select", required: true, options: [{ value: "customer", label: "مشتری" }, { value: "admin", label: "مدیران" }] },
    { name: "pattern_code", label: "کد پترن آی‌پی‌پنل", kind: "text", ltr: true, hint: "پس از تأیید پترن در پنل آی‌پی‌پنل وارد کنید؛ خالی یعنی ارسال متن ساده" },
    { name: "body", label: "متن پیامک", kind: "textarea", required: true, span: 2, hint: "متغیرها با آکولاد نوشته می‌شوند، مثل {order_number} {code} {product}. نام متغیرها باید با پترن یکی باشد." },
    { name: "is_active", label: "فعال", kind: "checkbox" },
  ];
  const columns: Column[] = [
    { key: "key", label: "کلید", className: "font-mono text-xs" }, { key: "title", label: "عنوان" },
    { key: "audience", label: "گیرنده", render: (r) => (str(r, "audience") === "admin" ? "مدیران" : "مشتری") },
    { key: "pattern_code", label: "پترن", render: (r) => (str(r, "pattern_code") ? <ToneBadge tone="success">دارد</ToneBadge> : <ToneBadge tone="neutral">متن ساده</ToneBadge>) },
    { key: "body", label: "متن", className: "max-w-sm truncate text-fg-muted" }, { key: "is_active", label: "وضعیت", render: active },
  ];
  return <ResourceCrud title="قالب‌های پیامک" endpoint="sms/templates/" columns={columns} fields={fields} />;
}

type DeliveryInfo = { label: string; tone: "success" | "warning" | "danger" };
const failedDelivery: DeliveryInfo = { label: "ناموفق", tone: "danger" };
const deliveryBadge: Record<string, DeliveryInfo> = {
  sent: { label: "ارسال شد (تحویل به پنل پیامک)", tone: "success" },
  simulated: { label: "سیستمی (ارسال نشده)", tone: "warning" },
  failed: failedDelivery,
};
const deliveryShort: Record<string, string> = { sent: "ارسال شد", simulated: "سیستمی", failed: "ناموفق" };

function DeliveryBadge({ row, short }: { row: Row; short?: boolean }) {
  const info = deliveryBadge[str(row, "delivery")] ?? failedDelivery;
  return <ToneBadge tone={info.tone}>{short ? (deliveryShort[str(row, "delivery")] ?? info.label) : info.label}</ToneBadge>;
}

function LogField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  );
}

function SmsLogDetail({ row, onClose }: { row: Row; onClose: () => void }) {
  const kindLabel = providerKinds.find((kind) => kind.value === str(row, "provider_kind"))?.label ?? "—";
  return (
    <Modal open onClose={onClose} title="جزئیات پیامک" wide>
      <dl className="grid gap-4 sm:grid-cols-2">
        <LogField label="زمان">{dateCell("created_at")(row)}</LogField>
        <LogField label="موبایل"><span className="font-mono" dir="ltr">{str(row, "mobile")}</span></LogField>
        <LogField label="وضعیت"><DeliveryBadge row={row} /></LogField>
        <LogField label="ارائه‌دهنده">{str(row, "provider") || "—"} <span className="text-xs text-fg-muted">({kindLabel})</span></LogField>
        <LogField label="قالب"><span className="font-mono text-xs" dir="ltr">{str(row, "template_key") || "متن آزاد"}</span></LogField>
        <LogField label="کد پترن"><span className="font-mono text-xs" dir="ltr">{str(row, "pattern_code") || "—"}</span></LogField>
      </dl>
      {str(row, "delivery") === "simulated" && (
        <p className="mt-4 rounded-xl bg-surface-sunken p-3 text-xs text-fg-muted">
          هیچ سرویس پیامکی واقعی فعال نبود، پس این پیام فقط در سیستم ثبت شد و به گوشی نرسید.
        </p>
      )}
      <section className="mt-5">
        <h3 className="mb-2 text-sm font-bold">متن پیامک</h3>
        <p className="whitespace-pre-wrap rounded-xl bg-surface-sunken p-3 text-sm">{str(row, "text")}</p>
      </section>
      <section className="mt-5">
        <h3 className="mb-2 text-sm font-bold">پاسخ خام ارائه‌دهنده</h3>
        <pre dir="ltr" className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-surface-sunken p-3 text-left text-xs">{str(row, "response") || "—"}</pre>
      </section>
    </Modal>
  );
}

export function SmsLogsScreen() {
  const [open, setOpen] = useState<Row | null>(null);
  const [delivery, setDelivery] = useListParam("delivery");
  const columns: Column[] = [
    { key: "created_at", label: "زمان", render: dateCell("created_at") }, { key: "mobile", label: "موبایل", className: "font-mono text-left [direction:ltr]" },
    { key: "text", label: "متن", className: "max-w-sm truncate" }, { key: "provider", label: "ارائه‌دهنده" }, { key: "template_key", label: "قالب", className: "font-mono text-xs" },
    { key: "delivery", label: "وضعیت", render: (r) => <DeliveryBadge row={r} short /> },
  ];
  return (
    <>
      <ResourceCrud
        title="گزارش پیامک‌ها" description="برای دیدن جزئیات کامل هر پیام، روی ردیف آن بزنید. «سیستمی» یعنی پیام فقط ثبت شده و به پنل پیامکی داده نشده است."
        endpoint="sms/logs/" columns={columns} fields={[]} readOnly searchable onRowOpen={setOpen} filterParams={{ delivery: delivery || undefined }}
        filters={<FilterSelect label="وضعیت" value={delivery} onChange={setDelivery} options={Object.entries(deliveryShort).map(([value, label]) => ({ value, label }))} />}
      />
      {open && <SmsLogDetail row={open} onClose={() => setOpen(null)} />}
    </>
  );
}

export function GatewaysScreen() {
  const fields: FieldDef[] = [
    { name: "title", label: "عنوان", kind: "text", required: true },
    { name: "kind", label: "درگاه", kind: "select", required: true, options: gatewayKinds },
    { name: "merchant_id", label: "مرچنت‌کد / کلید اتصال", kind: "password", secret: true, ltr: true, hint: "برای سلام‌پی، کلید اتصال (Client Secret) پنل سلام‌پی را وارد کنید. تا وقتی خالی باشد، سلام‌پی به مشتری نمایش داده نمی‌شود." },
    { name: "sandbox", label: "حالت آزمایشی (sandbox)", kind: "checkbox" },
    { name: "is_active", label: "فعال", kind: "checkbox" },
    { name: "is_default", label: "درگاه پیش‌فرض", kind: "checkbox" },
    { name: "icon", label: "تصویر درگاه", kind: "image", hint: "لوگوی درگاه که هنگام انتخاب درگاه به مشتری نمایش داده می‌شود (PNG، JPG یا WebP). اگر خالی باشد، لوگوی آماده‌ی همان درگاه نمایش داده می‌شود." },
    { name: "fee_percent", label: "کارمزد درگاه (درصد)", kind: "number", ltr: true, hint: "درصدی از قیمت کالاها که هنگام پرداخت با این درگاه به مبلغ سفارش اضافه می‌شود؛ ۰ یعنی بدون کارمزد." },
    { name: "description", label: "توضیح کوتاه", kind: "text", span: 2, hint: "یک جمله زیر عنوان درگاه که همیشه در صفحه‌ی پرداخت دیده می‌شود." },
    { name: "details", label: "توضیحات کامل", kind: "textarea", span: 2, hint: "هر نکته در یک خط؛ وقتی مشتری این روش را انتخاب کند نمایش داده می‌شود." },
    { name: "fee_note", label: "دلیل کارمزد", kind: "textarea", span: 2, hint: "به مشتری توضیح می‌دهد چرا کارمزد اضافه می‌شود؛ فقط وقتی کارمزد بیشتر از صفر باشد نمایش داده می‌شود." },
    { name: "installment_months", label: "تعداد اقساط ماهانه", kind: "number", hint: "زیر قیمت محصولات «پرداخت اولیه + قسط هر ماه» با این درگاه نوشته می‌شود؛ ۰ یعنی نمایش داده نشود." },
    { name: "installment_down_percent", label: "پرداخت اولیه (درصد)", kind: "number", hint: "سهمی از مبلغ که مشتری هنگام خرید می‌پردازد؛ مثلاً ۲۵ برای خرید چهار‌قسطه." },
    { name: "test_mobiles", label: "شماره‌های مجاز درگاه آزمایشی", kind: "textarea", span: 2, ltr: true, hint: "فقط برای درگاه آزمایشی: هر شماره در یک خط یا با کاما جدا. فقط همین شماره‌ها می‌توانند با آن «پرداخت» کنند؛ بقیه‌ی مشتریان از درگاه واقعی استفاده می‌کنند." },
  ];
  const columns: Column[] = [
    { key: "icon", label: "تصویر", render: (r) => <GatewayLogo gateway={{ icon: str(r, "icon") || null, kind: str(r, "kind") }} /> },
    { key: "title", label: "عنوان" }, { key: "kind", label: "نوع" },
    { key: "fee_percent", label: "کارمزد", render: (r) => `${str(r, "fee_percent") || "0"}٪` },
    { key: "sandbox", label: "آزمایشی", render: (r) => (bool(r, "sandbox") ? "بله" : "خیر") },
    { key: "is_default", label: "پیش‌فرض", render: (r) => (bool(r, "is_default") ? <ToneBadge tone="primary">پیش‌فرض</ToneBadge> : "—") },
    { key: "is_active", label: "وضعیت", render: active },
  ];
  return <ResourceCrud title="درگاه‌های پرداخت" description="مرچنت‌کد پس از ذخیره نمایش داده نمی‌شود. درگاه آزمایشی در محیط production فقط برای شماره‌های مجاز کار می‌کند." endpoint="payments/gateways/" columns={columns} fields={fields} />;
}

export function PaymentsScreen() {
  const columns: Column[] = [
    { key: "created_at", label: "زمان", render: dateCell("created_at") }, { key: "order_number", label: "سفارش", className: "font-mono" },
    { key: "gateway_title", label: "درگاه" }, { key: "amount", label: "مبلغ", render: (r) => formatToman(num(r, "amount")) },
    { key: "status", label: "وضعیت", render: (r) => <ToneBadge tone={str(r, "status") === "paid" ? "success" : str(r, "status") === "failed" ? "danger" : "warning"}>{{ paid: "موفق", failed: "ناموفق", pending: "در انتظار" }[str(r, "status")] ?? str(r, "status")}</ToneBadge> },
    { key: "ref_id", label: "کد پیگیری", className: "font-mono text-xs" },
  ];
  return <ResourceCrud title="پرداخت‌ها" endpoint="payments/payments/" columns={columns} fields={[]} readOnly searchable />;
}

interface OriginDetail { key: string; label: string; ltr?: boolean; span?: boolean }

const ORIGIN_DETAILS: OriginDetail[] = [
  { key: "postal_code", label: "کد پستی مبدأ", ltr: true },
  { key: "sender_name", label: "نام و نام‌خانوادگی فرستنده" },
  { key: "sender_mobile", label: "موبایل فرستنده", ltr: true },
  { key: "address_line", label: "نشانی دقیق مبدأ", span: true },
];
const ORIGIN_FIELDS = ["province", "city", ...ORIGIN_DETAILS.map((detail) => detail.key)];

function ShippingOriginCard() {
  const [location, setLocation] = useState<{ province: string; city: string } | null>(null);
  const [details, setDetails] = useState<Record<string, string>>({});
  const serverErrors = useServerErrors(ORIGIN_FIELDS);
  useEffect(() => {
    let active = true;
    void adminGet("shipping/origin/").then((r) => {
      if (!active || !r.ok) return;
      setLocation({ province: r.data.province ? String(r.data.province) : "", city: r.data.city ? String(r.data.city) : "" });
      setDetails(Object.fromEntries(ORIGIN_DETAILS.map((detail) => [detail.key, str(r.data, detail.key)])));
    });
    return () => {
      active = false;
    };
  }, []);
  if (!location) return null;
  const save = async () => {
    const result = await adminAction("PUT", "shipping/origin/", {
      province: location.province ? Number(location.province) : null,
      city: location.city ? Number(location.city) : null,
      ...Object.fromEntries(ORIGIN_DETAILS.map((detail) => [detail.key, details[detail.key] ?? ""])),
    });
    serverErrors.capture(result);
  };
  return (
    <Card title="مبدأ ارسال مرسوله‌ها" className="mb-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <LocationSelect province={location.province} city={location.city} onChange={(value) => { setLocation(value); serverErrors.clear("province"); serverErrors.clear("city"); }} provinceError={serverErrors.of("province") ?? serverErrors.general} cityError={serverErrors.of("city")} />
        {ORIGIN_DETAILS.map((detail) => (
          <div key={detail.key} className={detail.span ? "sm:col-span-2" : undefined}>
            <label htmlFor={`origin-${detail.key}`} className="mb-1 block text-xs text-fg-muted">{detail.label}</label>
            <input
              id={`origin-${detail.key}`} dir={detail.ltr ? "ltr" : undefined} value={details[detail.key] ?? ""}
              onChange={(event) => { setDetails((current) => ({ ...current, [detail.key]: event.target.value })); serverErrors.clear(detail.key); }}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary"
            />
            <FieldError message={serverErrors.of(detail.key)} />
          </div>
        ))}
        <div className="flex items-end justify-end sm:col-span-2"><Button onClick={() => void save()}>ذخیره</Button></div>
      </div>
    </Card>
  );
}

export function ShippingProvidersScreen() {
  const fields: FieldDef[] = [
    { name: "title", label: "عنوان", kind: "text", required: true },
    { name: "kind", label: "نوع", kind: "select", required: true, options: shippingKinds },
    { name: "base_cost", label: "هزینه‌ی پایه (تومان)", kind: "price" },
    { name: "per_kg_cost", label: "هزینه به‌ازای هر کیلو (تومان)", kind: "price" },
    { name: "free_over", label: "ارسال رایگان بالای (تومان)", kind: "price", hint: "۰ = غیرفعال" },
    { name: "fallback_cost", label: "هزینه‌ی جایگزین هنگام خطای وب‌سرویس", kind: "price", hint: "۰ = توقف پرداخت" },
    { name: "endpoint", label: "آدرس وب‌سرویس", kind: "text", ltr: true, span: 2 },
    { name: "token", label: "توکن", kind: "password", secret: true, ltr: true },
    { name: "username", label: "نام کاربری وب‌سرویس", kind: "text", ltr: true },
    { name: "password", label: "رمز وب‌سرویس", kind: "password", secret: true },
    { name: "tracking_url_template", label: "آدرس رهگیری مرسوله", kind: "text", ltr: true, span: 2, hint: "صفحه‌ی رهگیری شرکت حمل؛ به‌جای کد رهگیری بنویسید {code} . مثلاً https://tracking.post.ir/?id={code}" },
    { name: "courier_code", label: "کد حامل پستکس", kind: "text", ltr: true, hint: "فقط پستکس؛ مثلاً IR_POST ، CHAPAR ، POSTEX_EXPRESS" },
    { name: "service_type", label: "نوع سرویس پستکس", kind: "text", ltr: true, hint: "فقط پستکس؛ مثلاً EXPRESS ، PRIORITY ، DGX_STANDARD" },
    { name: "collection_type", label: "نحوه‌ی جمع‌آوری مرسوله", kind: "select", options: postexCollectionTypes, hint: "فقط پستکس؛ بسته را خودتان به شرکت پستی تحویل می‌دهید." },
    { name: "box_type_id", label: "شناسه‌ی جعبه‌ی پستکس", kind: "number", stepper: false, hint: "فقط پستکس؛ مثلاً ۹ برای جعبه‌ی سایز ۶، ۱۳ برای بزرگ‌تر از ۹" },
    { name: "origin_city_code", label: "کد شهر مبدأ پستکس", kind: "number", stepper: false, hint: "فقط پستکس؛ اگر شهر شما پشتیبانی نمی‌شود، کد نزدیک‌ترین شهر پشتیبانی‌شده (مثلاً شهرکرد ۲۳۶). خالی = شهر مبدأ ارسال" },
    { name: "is_tipax", label: "این روش تیپاکس است", kind: "checkbox", span: 2, hint: "برای تیپاکس معمولی و پس‌کرایه؛ کالاهای «فقط تیپاکس» تنها با این روش‌ها ارسال می‌شوند." },
    { name: "pay_on_delivery", label: "کرایه را مشتری هنگام تحویل بپردازد", kind: "checkbox", span: 2, hint: "مثلاً «تیپاکس پس‌کرایه»؛ در فهرست روش‌ها می‌آید و مبلغی آنلاین از مشتری گرفته نمی‌شود." },
    { name: "description", label: "توضیح برای مشتری", kind: "textarea", span: 2, hint: "کنار این روش در پرداخت و در سفارش نمایش داده می‌شود؛ برای باربری دلیل نبودن قیمت و راه هماهنگی را بنویسید." },
    { name: "is_active", label: "فعال", kind: "checkbox" },
    { name: "is_default", label: "پیش‌فرض", kind: "checkbox" },
  ];
  const columns: Column[] = [
    { key: "title", label: "عنوان" }, { key: "kind", label: "نوع" },
    { key: "base_cost", label: "پایه", render: (r) => formatToman(num(r, "base_cost")) },
    { key: "per_kg_cost", label: "هر کیلو", render: (r) => formatToman(num(r, "per_kg_cost")) },
    { key: "is_default", label: "پیش‌فرض", render: (r) => (bool(r, "is_default") ? <ToneBadge tone="primary">پیش‌فرض</ToneBadge> : "—") },
    { key: "is_active", label: "وضعیت", render: active },
  ];
  return <ResourceCrud title="روش‌های ارسال" description="هزینه‌ی ارسال هنگام تأیید سفارش از روش پیش‌فرض محاسبه می‌شود." endpoint="shipping/providers/" columns={columns} fields={fields} wide header={<ShippingOriginCard />} />;
}

export function RolesScreen() {
  const fields: FieldDef[] = [
    { name: "title", label: "عنوان نقش", kind: "text", required: true },
    { name: "slug", label: "نامک", kind: "text", required: true, ltr: true },
    { name: "permissions", label: "دسترسی‌ها", kind: "multiselect", span: 2, optionsFrom: { path: "rbac/permissions/", valueKey: "codename", labelKey: "description" } },
  ];
  const columns: Column[] = [
    { key: "title", label: "نقش" }, { key: "slug", label: "نامک", className: "font-mono text-xs" },
    { key: "permissions", label: "تعداد دسترسی", render: (r) => formatNumber(Array.isArray(r.permissions) ? r.permissions.length : 0) },
  ];
  return <ResourceCrud title="نقش‌ها و دسترسی‌ها" description="نقش‌هایی مثل پشتیبان یا کارشناس محتوا بسازید و دسترسی‌هایشان را مشخص کنید. سوپریوزر همیشه دسترسی کامل دارد." endpoint="rbac/roles/" columns={columns} fields={fields} wide />;
}
