"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDateTime, formatNumber, formatToman } from "@/lib/format";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import { ConfirmButton } from "@/features/admin/components/ui/confirm-button";
import type { Column } from "@/features/admin/components/ui/data-table";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { Modal } from "@/features/admin/components/ui/modal";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { StatCard } from "@/features/admin/components/ui/stat-card";
import { ToneBadge, type Tone } from "@/features/admin/components/ui/tone-badge";
import { adminAction, adminGet, type Row } from "@/features/admin/lib/api";
import { useListParam } from "@/features/admin/lib/list-url";
import { bool, num, record, str } from "@/features/admin/lib/row";

const sourceOptions = [{ value: "postex", label: "پستکس" }, { value: "payment", label: "درگاه پرداخت" }];
const operationOptions = [
  { value: "quote", label: "استعلام هزینه ارسال" }, { value: "register", label: "ثبت مرسوله" },
  { value: "status", label: "دریافت وضعیت مرسوله" }, { value: "label", label: "دریافت برچسب پستی" },
  { value: "payment_start", label: "شروع پرداخت" }, { value: "payment_verify", label: "تأیید پرداخت" },
];
const reasonOptions = [
  { value: "timeout", label: "پاسخ نداد (زمان انتظار تمام شد)" }, { value: "connection", label: "اتصال برقرار نشد" },
  { value: "http_error", label: "خطای سرور" }, { value: "rejected", label: "درخواست رد شد" }, { value: "bad_response", label: "پاسخ نامعتبر" },
];
const resolvedOptions = [{ value: "false", label: "بررسی‌نشده" }, { value: "true", label: "بررسی‌شده" }];
const reasonTone: Record<string, Tone> = { timeout: "warning", connection: "danger", http_error: "danger", rejected: "warning", bad_response: "neutral" };

const CONTEXT_LABELS: Record<string, string> = {
  destination_city: "شهر مقصد", items_total: "مبلغ کالاها", weight_grams: "وزن بسته (گرم)", size_cm: "ابعاد بسته (سانتی‌متر)",
  courier: "کوریر / سرویس", parcel_no: "شماره مرسوله در پستکس",
};

const dateOrDash = (value: string): string => (value ? formatDateTime(value) : "—");
const contextValue = (key: string, value: unknown): string => (key === "items_total" && typeof value === "number" ? formatToman(value) : String(value));

function ErrorsSummary({ version }: { version: number }) {
  const [summary, setSummary] = useState<Row | null>(null);
  useEffect(() => {
    let active = true;
    void adminGet("errors/events/summary/").then((r) => {
      if (active && r.ok) setSummary(r.data);
    });
    return () => {
      active = false;
    };
  }, [version]);
  if (!summary) return null;
  return (
    <div className="mb-4 grid grid-cols-3 gap-3">
      <StatCard label="بررسی‌نشده" value={formatNumber(num(summary, "unresolved"))} />
      <StatCard label="۲۴ ساعت اخیر" value={formatNumber(num(summary, "recent"))} />
      <StatCard label="کل خطاها" value={formatNumber(num(summary, "total"))} />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  );
}

function ErrorDetail({ row, onClose, onChanged }: { row: Row; onClose: () => void; onChanged: () => void }) {
  const id = str(row, "id");
  const context = Object.entries(record(row, "context"));
  const resolved = bool(row, "is_resolved");
  const change = async (method: "PATCH" | "DELETE", body?: unknown) => {
    const result = await adminAction(method, `errors/events/${id}/`, body);
    if (result.ok) {
      onChanged();
      onClose();
    }
  };
  return (
    <Modal open onClose={onClose} title="جزئیات خطا" wide>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="زمان رویداد">{dateOrDash(str(row, "created_at"))}</Field>
        <Field label="سرویس و عملیات">{str(row, "source_label")} — {str(row, "operation_label")}</Field>
        <Field label="روش ارسال">{str(row, "method_title") || "—"}</Field>
        <Field label="نوع خطا"><ToneBadge tone={reasonTone[str(row, "reason")] ?? "neutral"}>{str(row, "reason_label")}</ToneBadge>{num(row, "http_status") > 0 && <span className="ms-2 font-mono text-xs" dir="ltr">HTTP {num(row, "http_status")}</span>}</Field>
        <Field label="کاربر">
          {str(row, "user") ? <Link href={`/admin/users/${str(row, "user")}`} className="font-mono text-primary-ink" dir="ltr">{str(row, "user_mobile") || str(row, "user")}</Link> : "—"}
        </Field>
        <Field label="سفارش"><span className="font-mono" dir="ltr">{str(row, "order_number") || "—"}</span></Field>
        {bool(row, "fallback_used") && <div className="sm:col-span-2"><ToneBadge tone="success">قیمت جایگزین تنظیم‌شده جلوی توقف مشتری را گرفت</ToneBadge></div>}
      </dl>
      {context.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-2 text-sm font-bold">اطلاعات درخواست</h3>
          <dl className="grid grid-cols-1 gap-3 rounded-xl bg-surface-sunken p-3 sm:grid-cols-2">
            {context.map(([key, value]) => <Field key={key} label={CONTEXT_LABELS[key] ?? key}>{contextValue(key, value)}</Field>)}
          </dl>
        </section>
      )}
      <section className="mt-5">
        <h3 className="mb-2 text-sm font-bold">پاسخ یا پیام فنی</h3>
        <pre dir="ltr" className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-surface-sunken p-3 text-left text-xs">{str(row, "detail") || "—"}</pre>
      </section>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <ConfirmButton label="حذف این خطا" title="حذف خطا" message="این رکورد برای همیشه پاک می‌شود." onConfirm={() => change("DELETE")} />
        <Button variant={resolved ? "soft" : "primary"} onClick={() => void change("PATCH", { is_resolved: !resolved })}>
          {resolved ? "بازگرداندن به بررسی‌نشده" : "بررسی شد"}
        </Button>
      </div>
    </Modal>
  );
}

export function ErrorsScreen() {
  const [source, setSource] = useListParam("source");
  const [operation, setOperation] = useListParam("operation");
  const [reason, setReason] = useListParam("reason");
  const [resolved, setResolved] = useListParam("resolved", "false");
  const [version, setVersion] = useState(0);
  const [open, setOpen] = useState<Row | null>(null);
  const columns: Column[] = [
    { key: "created_at", label: "زمان", render: (r) => dateOrDash(str(r, "created_at")) },
    { key: "operation_label", label: "عملیات", render: (r) => <span>{str(r, "source_label")}<span className="block text-xs text-fg-muted">{str(r, "operation_label")}</span></span> },
    { key: "method_title", label: "روش ارسال", render: (r) => str(r, "method_title") || "—" },
    { key: "reason_label", label: "خطا", render: (r) => <ToneBadge tone={reasonTone[str(r, "reason")] ?? "neutral"}>{str(r, "reason_label")}</ToneBadge> },
    { key: "user_mobile", label: "کاربر", className: "font-mono text-xs", render: (r) => str(r, "user_mobile") || "—" },
    { key: "order_number", label: "سفارش", className: "font-mono text-xs", render: (r) => str(r, "order_number") || "—" },
    { key: "is_resolved", label: "وضعیت", render: (r) => <ToneBadge tone={bool(r, "is_resolved") ? "success" : "danger"}>{bool(r, "is_resolved") ? "بررسی شد" : "بررسی‌نشده"}</ToneBadge> },
  ];
  const refresh = () => setVersion((v) => v + 1);
  return (
    <div>
      <PageHeader
        title="خطاها"
        description="هر خطایی که از سرویس‌های بیرونی مثل پستکس دریافت شود، با زمان، کاربر و پاسخ دریافتی اینجا ثبت می‌شود."
        actions={<ConfirmButton label="همه را بررسی‌شده کن" title="علامت‌گذاری همه" message="همه‌ی خطاهای بررسی‌نشده به‌عنوان بررسی‌شده علامت می‌خورند." onConfirm={async () => { await adminAction("POST", "errors/events/resolve-all/"); refresh(); }} className="rounded-xl border border-border px-3 py-2 text-sm hover:bg-surface-sunken" />}
      />
      <ErrorsSummary version={version} />
      <ResourceList
        endpoint="errors/events/"
        columns={columns}
        searchable
        params={{ source: source || undefined, operation: operation || undefined, reason: reason || undefined, is_resolved: resolved || undefined, v: String(version) }}
        onRowClick={setOpen}
        filters={
          <>
            <FilterSelect label="سرویس" value={source} options={sourceOptions} onChange={setSource} />
            <FilterSelect label="عملیات" value={operation} options={operationOptions} onChange={setOperation} />
            <FilterSelect label="نوع خطا" value={reason} options={reasonOptions} onChange={setReason} />
            <FilterSelect label="وضعیت" value={resolved} options={resolvedOptions} onChange={setResolved} />
          </>
        }
      />
      {open && <ErrorDetail row={open} onClose={() => setOpen(null)} onChanged={refresh} />}
    </div>
  );
}
