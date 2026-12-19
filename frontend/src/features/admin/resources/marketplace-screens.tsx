"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { notify } from "@/lib/api/client";
import { formatDateTime, formatNumber } from "@/lib/format";
import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import type { Column } from "@/features/admin/components/ui/data-table";
import { Modal } from "@/features/admin/components/ui/modal";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { adminAction, adminGet, type Row } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";
import { bool, num, record, rows as rowsOf, str } from "@/features/admin/lib/row";

const kinds = [
  { value: "torob", label: "ترب" }, { value: "snapp", label: "اسنپ" }, { value: "basalam", label: "باسلام" },
  { value: "emalls", label: "ایمالز" }, { value: "google", label: "گوگل مرچنت" }, { value: "generic", label: "عمومی" },
];
const formats = [{ value: "json", label: "JSON" }, { value: "xml", label: "XML (RSS 2.0 / Google Merchant)" }, { value: "csv", label: "CSV" }];

const fields: FieldDef[] = [
  { name: "name", label: "نام مارکت‌پلیس", kind: "text", required: true },
  { name: "slug", label: "نامک (در آدرس فید)", kind: "text", required: true, ltr: true },
  { name: "kind", label: "نوع", kind: "select", required: true, options: kinds },
  { name: "default_format", label: "قالب پیش‌فرض فید", kind: "select", required: true, options: formats },
  { name: "price_unit", label: "واحد قیمت در فید", kind: "select", required: true, options: [{ value: "rial", label: "ریال" }, { value: "toman", label: "تومان" }], hint: "واحد موردانتظار هر مارکت‌پلیس را از مستندات آن تأیید کنید." },
  { name: "price_markup_percent", label: "تعدیل قیمت برای این مارکت‌پلیس (٪)", kind: "number", hint: "مثلاً ۵ برای ۵٪ افزایش؛ بین ۵۰- تا ۲۰۰" },
  { name: "min_stock", label: "حداقل موجودی برای نمایش", kind: "number" },
  { name: "include_out_of_stock", label: "کالاهای ناموجود هم در فید باشند", kind: "checkbox" },
  { name: "is_active", label: "فعال", kind: "checkbox" },
  { name: "categories", label: "فقط این دسته‌ها در فید (خالی = همه)", kind: "multiselect", span: 2, optionsFrom: { path: "catalog/categories/tree/", labelKey: "name", tree: true } },
  { name: "utm_source", label: "utm_source (خالی = نامک)", kind: "text", ltr: true },
  { name: "utm_medium", label: "utm_medium", kind: "text", ltr: true },
  { name: "push_url", label: "آدرس وب‌هوک همگام‌سازی (اختیاری)", kind: "text", ltr: true, span: 2, hint: "با هر تغییر محصول، آیتم جدید به این آدرس POST می‌شود (با امضای HMAC)." },
  { name: "push_secret", label: "کلید امضای وب‌هوک", kind: "password", secret: true, span: 2 },
  { name: "publishing_enabled", label: "انتشار محصولات در مارکت‌پلیس", kind: "checkbox", span: 2, hint: "تا وقتی خاموش است هیچ محصولی به مارکت‌پلیس داده نمی‌شود (ترب فهرست خالی می‌بیند)." },
  { name: "products_visible", label: "نمایش محصولات در ترب", kind: "checkbox", span: 2, hint: "خاموش = ترب محصولات را می‌گیرد ولی همه‌ی آن‌ها غیرفعال می‌مانند و هر ۱۵ دقیقه دوباره غیرفعال می‌شوند. بعد از روشن کردن، دکمه «همگام‌سازی با ترب» را بزنید." },
  { name: "order_tracking_enabled", label: "اجازه‌ی ردیابی سفارش‌ها به ترب (فقط ترب)", kind: "checkbox", span: 2, hint: "با روشن بودن، ترب فقط سفارش‌های آمده از کلیک خودش را می‌خواند. خاموش = بدون دسترسی." },
  { name: "shop_api_token", label: "توکن Shop API ترب (فقط ترب)", kind: "password", secret: true, ltr: true, span: 2, hint: "از پنل فروشندگان ترب، بخش «دسترسی API» ساخته می‌شود." },
];

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div>
      <p className="mb-1 text-xs text-fg-muted">{label}</p>
      <div className="flex items-center gap-2">
        <input readOnly dir="ltr" value={value} onFocus={(e) => e.target.select()} className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 font-mono text-xs" />
        <Button variant="soft" onClick={copy} className="h-10 px-3" aria-label="کپی">{copied ? <Check className="size-4" /> : <Copy className="size-4" />}</Button>
      </div>
    </div>
  );
}

function FeedLinksButton({ row, reload }: { row: Row; reload: () => void }) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Row | null>(null);
  const urls = record(row, "feed_urls");
  const showPreview = async () => {
    const result = await adminGet(`marketplace/marketplaces/${str(row, "id")}/preview/`);
    if (result.ok) setPreview(result.data);
    else notify(result);
  };
  const renew = async () => {
    const result = await adminAction("POST", `marketplace/marketplaces/${str(row, "id")}/regenerate-token/`);
    if (result.ok) {
      setOpen(false);
      reload();
    }
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="rounded-lg px-2 py-1 text-xs text-primary-ink hover:bg-primary-soft">لینک فید</button>
      <Modal open={open} onClose={() => { setOpen(false); setPreview(null); }} title={`فید ${str(row, "name")}`} wide>
        <div className="flex flex-col gap-4">
          <p className="text-xs leading-6 text-fg-muted">این آدرس‌ها را به مارکت‌پلیس بدهید. توکن مثل رمز است؛ با «توکن جدید» آدرس قبلی از کار می‌افتد. ترجیحاً توکن را در هدر <code dir="ltr">X-Feed-Token</code> یا <code dir="ltr">Authorization: Bearer</code> بفرستید.</p>
          {["json", "xml", "csv"].map((format) => <CopyRow key={format} label={format.toUpperCase()} value={str(urls, format)} />)}
          <div className="flex flex-wrap gap-2">
            <Button variant="soft" onClick={showPreview}>پیش‌نمایش آیتم‌ها</Button>
            <Button variant="ghost" onClick={renew} className="text-danger">ساخت توکن جدید</Button>
          </div>
          {preview && (
            <div className="rounded-xl border border-border p-3 text-sm">
              <p className="mb-2 font-medium">{formatNumber(num(preview, "total"))} کالا در فید — نمونه:</p>
              <ul className="flex flex-col gap-1.5">
                {rowsOf(preview, "items").map((item) => (
                  <li key={str(item, "page_unique")} className="flex items-center justify-between gap-2">
                    <span className="truncate">{str(item, "title")}</span>
                    <span className="shrink-0 text-xs text-fg-muted">{formatNumber(num(item, "current_price"))} {str(item, "currency")}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}

function TorobSyncButton({ row }: { row: Row }) {
  const [busy, setBusy] = useState(false);
  if (str(row, "kind") !== "torob" || !bool(row, "has_shop_api_token")) return null;
  const sync = async () => {
    setBusy(true);
    await adminAction("POST", `marketplace/marketplaces/${str(row, "id")}/torob-sync/`);
    setBusy(false);
  };
  return <button type="button" disabled={busy} onClick={sync} className="rounded-lg px-2 py-1 text-xs text-primary-ink hover:bg-primary-soft disabled:opacity-50">همگام‌سازی با ترب</button>;
}

export function MarketplacesScreen() {
  const columns: Column[] = [
    { key: "name", label: "مارکت‌پلیس", render: (r) => <span className="font-medium">{str(r, "name")}</span> },
    { key: "kind", label: "نوع", render: (r) => kinds.find((k) => k.value === str(r, "kind"))?.label ?? str(r, "kind") },
    { key: "price_unit", label: "واحد قیمت", render: (r) => (str(r, "price_unit") === "toman" ? "تومان" : "ریال") },
    { key: "price_markup_percent", label: "تعدیل قیمت", render: (r) => `${formatNumber(num(r, "price_markup_percent"))}٪` },
    { key: "last_feed_at", label: "آخرین دریافت فید", render: (r) => (str(r, "last_feed_at") ? formatDateTime(str(r, "last_feed_at")) : "هنوز دریافت نشده") },
    { key: "is_active", label: "وضعیت", render: (r) => <ToneBadge tone={bool(r, "is_active") ? "success" : "neutral"}>{bool(r, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge> },
  ];
  return (
    <ResourceCrud
      title="اتصال به مارکت‌پلیس‌ها"
      description="برای هر مارکت‌پلیس (ترب، اسنپ، ...) یک فید محافظت‌شده با توکن بسازید و آدرس آن را در پنل آن‌ها ثبت کنید. قیمت خرید هرگز در فید نیست."
      endpoint="marketplace/marketplaces/"
      columns={columns}
      fields={fields}
      wide
      extraActions={(row, reload) => (
        <>
          <FeedLinksButton row={row} reload={reload} />
          <TorobSyncButton row={row} />
        </>
      )}
    />
  );
}

export function FeedLogsScreen() {
  const columns: Column[] = [
    { key: "created_at", label: "زمان", render: (r) => formatDateTime(str(r, "created_at")) },
    { key: "marketplace_name", label: "مارکت‌پلیس" }, { key: "format", label: "قالب", className: "font-mono text-xs" },
    { key: "page", label: "صفحه", render: (r) => formatNumber(num(r, "page")) }, { key: "items", label: "تعداد آیتم", render: (r) => formatNumber(num(r, "items")) },
    { key: "duration_ms", label: "زمان پاسخ (ms)", render: (r) => formatNumber(num(r, "duration_ms")) }, { key: "ip", label: "IP", className: "font-mono text-xs" },
    { key: "user_agent", label: "User-Agent", className: "max-w-48 truncate text-xs text-fg-muted" },
  ];
  return <ResourceCrud title="لاگ دریافت فید" description="هر بار که مارکت‌پلیس فید را می‌خواند اینجا ثبت می‌شود." endpoint="marketplace/feed-logs/" columns={columns} fields={[]} readOnly />;
}

export function PushLogsScreen() {
  const columns: Column[] = [
    { key: "created_at", label: "زمان", render: (r) => formatDateTime(str(r, "created_at")) },
    { key: "marketplace_name", label: "مارکت‌پلیس" }, { key: "product_id", label: "شناسه محصول" },
    { key: "success", label: "نتیجه", render: (r) => <ToneBadge tone={bool(r, "success") ? "success" : "danger"}>{bool(r, "success") ? "موفق" : "ناموفق"}</ToneBadge> },
    { key: "status_code", label: "کد پاسخ" }, { key: "response", label: "پاسخ", className: "max-w-64 truncate text-xs text-fg-muted" },
  ];
  return <ResourceCrud title="لاگ همگام‌سازی (وب‌هوک)" endpoint="marketplace/push-logs/" columns={columns} fields={[]} readOnly />;
}

