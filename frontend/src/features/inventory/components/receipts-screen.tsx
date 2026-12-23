"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDateTime, formatNumber, formatToman } from "@/lib/format";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import { ConfirmButton } from "@/features/admin/components/ui/confirm-button";
import type { Column } from "@/features/admin/components/ui/data-table";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { Modal } from "@/features/admin/components/ui/modal";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { adminAction, adminGet, type Row } from "@/features/admin/lib/api";
import { useListParam } from "@/features/admin/lib/list-url";
import { num, rows, str } from "@/features/admin/lib/row";
import { ReceiptForm } from "@/features/inventory/components/receipt-form";
import { receiptStatusOptions, receiptStatusTone } from "@/features/inventory/lib/labels";
import { receiptsTour } from "@/features/inventory/lib/tours";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";

const columns: Column[] = [
  { key: "number", label: "شماره رسید", primary: true, className: "font-mono text-xs" },
  { key: "supplier_name", label: "تأمین‌کننده", render: (row) => str(row, "supplier_name") || "—" },
  { key: "invoice_number", label: "شماره فاکتور", className: "font-mono text-xs", render: (row) => str(row, "invoice_number") || "—" },
  { key: "units", label: "تعداد کل", render: (row) => formatNumber(num(row, "units")) },
  { key: "total", label: "جمع", render: (row) => formatToman(num(row, "total")) },
  { key: "status", label: "وضعیت", render: (row) => <ToneBadge tone={receiptStatusTone[str(row, "status")] ?? "neutral"}>{str(row, "status_label")}</ToneBadge> },
  { key: "created_at", label: "ثبت", hideOnMobile: true, render: (row) => formatDateTime(str(row, "created_at")) },
];

type Dialog = { kind: "new" } | { kind: "view"; receipt: Row } | { kind: "edit"; receipt: Row } | null;

function ReceiptView({ receipt, onEdit, onChanged }: { receipt: Row; onEdit: () => void; onChanged: () => void }) {
  const draft = str(receipt, "status") === "draft";
  const id = str(receipt, "id");
  const act = async (method: "POST" | "DELETE", path: string) => {
    const result = await adminAction(method, path);
    if (result.ok) onChanged();
  };
  return (
    <div>
      <dl className="mb-4 grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-fg-muted">تأمین‌کننده</dt><dd className="font-medium">{str(receipt, "supplier_name") || "—"}</dd></div>
        <div><dt className="text-xs text-fg-muted">شماره فاکتور</dt><dd className="font-medium" dir="ltr">{str(receipt, "invoice_number") || "—"}</dd></div>
        <div><dt className="text-xs text-fg-muted">ثبت‌کننده</dt><dd className="font-medium">{str(receipt, "created_by_name")}</dd></div>
        <div><dt className="text-xs text-fg-muted">تاریخ تأیید</dt><dd className="font-medium">{str(receipt, "confirmed_at") ? formatDateTime(str(receipt, "confirmed_at")) : "—"}</dd></div>
      </dl>
      <ul className="grid grid-cols-1 gap-2">
        {rows(receipt, "lines").map((line) => (
          <li key={str(line, "id")} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-sm">
            <span>{str(line, "product_title")}{str(line, "variant_label") && <span className="text-fg-muted"> — {str(line, "variant_label")}</span>}</span>
            <span className="text-xs text-fg-muted">{formatNumber(num(line, "quantity"))} عدد × {formatToman(num(line, "unit_cost"))} = <b className="text-fg">{formatToman(num(line, "line_total"))}</b></span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm">جمع رسید: <b>{formatToman(num(receipt, "total"))}</b></p>
      {str(receipt, "note") && <p className="mt-2 text-sm text-fg-muted">{str(receipt, "note")}</p>}
      {draft && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <ConfirmButton label="حذف پیش‌نویس" title="حذف رسید" message="این پیش‌نویس برای همیشه پاک می‌شود." onConfirm={() => act("DELETE", `inventory/receipts/${id}/`)} />
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onEdit}>ویرایش</Button>
            <Button onClick={() => void act("POST", `inventory/receipts/${id}/confirm/`)}>تأیید و ورود به انبار</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Goods-received receipts: draft, review and confirm into stock. */
export function ReceiptsScreen() {
  const [status, setStatus] = useListParam("status");
  const [version, setVersion] = useState(0);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [ready, setReady] = useState(false);
  const tour = useTour({ ...receiptsTour, ready });
  const done = () => {
    setDialog(null);
    setVersion((v) => v + 1);
  };
  const open = async (row: Row) => {
    const result = await adminGet(`inventory/receipts/${str(row, "id")}/`);
    if (result.ok) setDialog({ kind: "view", receipt: result.data });
  };
  return (
    <div>
      <PageHeader
        title="رسید ورود کالا"
        description="خرید از تأمین‌کننده را ثبت کنید. با تأیید رسید، موجودی افزایش می‌یابد و قیمت خرید کالا به‌روز می‌شود."
        actions={
          <>
            <TourHelpButton tour={tour} />
            <Button data-tour="receipt-new" onClick={() => setDialog({ kind: "new" })}><Plus className="size-4" />رسید جدید</Button>
          </>
        }
      />
      <div data-tour="receipts-table">
        <ResourceList
          endpoint="inventory/receipts/" columns={columns} searchable
          params={{ status: status || undefined, v: String(version) }}
          onRowClick={(row) => void open(row)} onLoaded={() => setReady(true)}
          filters={<FilterSelect label="وضعیت" value={status} options={receiptStatusOptions} onChange={setStatus} />}
        />
      </div>
      <Modal open={dialog !== null} onClose={() => setDialog(null)} wide title={dialog?.kind === "new" ? "رسید جدید" : dialog?.kind === "edit" ? "ویرایش پیش‌نویس" : `رسید ${dialog?.kind === "view" ? str(dialog.receipt, "number") : ""}`}>
        {dialog?.kind === "new" && <ReceiptForm receipt={null} onSaved={done} />}
        {dialog?.kind === "edit" && <ReceiptForm receipt={dialog.receipt} onSaved={done} />}
        {dialog?.kind === "view" && <ReceiptView receipt={dialog.receipt} onEdit={() => setDialog({ kind: "edit", receipt: dialog.receipt })} onChanged={done} />}
      </Modal>
      <Tour tour={tour} />
    </div>
  );
}
