"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDateTime, formatDay, formatToman } from "@/lib/format";
import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import type { Column } from "@/features/admin/components/ui/data-table";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { Modal } from "@/features/admin/components/ui/modal";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge, type Tone } from "@/features/admin/components/ui/tone-badge";
import { adminAction, type Row } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";
import { useListParam } from "@/features/admin/lib/list-url";
import { bool, num, record, rows, str } from "@/features/admin/lib/row";
import { lineTitle } from "@/features/inventory/lib/variant-options";
import { unitActions, unitStatusOptions } from "@/features/inventory/lib/unit-config";

const statusTone: Record<string, Tone> = { in_stock: "success", sold: "primary", defective: "warning", written_off: "neutral" };

const tradeInFields: FieldDef[] = [
  { name: "product", label: "کالا (سریال‌دار)", kind: "select", required: true, optionsFrom: { path: "catalog/products/", labelKey: "title", query: { tracks_serials: "true" } } },
  { name: "variant", label: "تنوع / رنگ", kind: "variant", variantOf: "product" },
  { name: "serial", label: "سریال / IMEI", kind: "text", required: true, ltr: true },
  { name: "cost", label: "مبلغ خرید از مشتری (تومان)", kind: "price", required: true },
  { name: "seller_name", label: "نام فروشنده (مشتری)", kind: "text", required: true },
  { name: "payment_account", label: "پرداخت از", kind: "select", required: true, optionsFrom: { path: "treasury/money-accounts/", valueKey: "account", labelKey: "name" } },
  { name: "date", label: "تاریخ", kind: "date", required: true },
  { name: "note", label: "وضعیت ظاهری / توضیحات", kind: "text", span: 2 },
];

function UnitDetail({ unit, onChanged }: { unit: Row; onChanged: () => void }) {
  const warranty = record(unit, "warranty");
  const run = async (path: string) => {
    const result = await adminAction("POST", `inventory/units/${str(unit, "id")}/${path}/`, {});
    if (result.ok) onChanged();
  };
  return (
    <div className="grid gap-4 text-sm">
      <dl className="grid grid-cols-2 gap-2">
        <dt className="text-fg-muted">کالا</dt><dd>{lineTitle(unit, "product_title")}</dd>
        <dt className="text-fg-muted">قیمت خرید این دستگاه</dt><dd>{formatToman(num(unit, "cost"))}</dd>
        {str(unit, "sold_at") && (<><dt className="text-fg-muted">فروش</dt><dd>{formatDateTime(str(unit, "sold_at"))} — {formatToman(num(unit, "sold_price"))}</dd></>)}
        {str(unit, "buyer_name") && (<><dt className="text-fg-muted">خریدار</dt><dd>{str(unit, "buyer_name")} {str(unit, "buyer_mobile")}</dd></>)}
        {str(unit, "warranty_ends_on") && (<><dt className="text-fg-muted">گارانتی تا</dt><dd>{formatDay(str(unit, "warranty_ends_on"))} <ToneBadge tone={bool(warranty, "active") ? "success" : "danger"}>{bool(warranty, "active") ? `${num(warranty, "days_left")} روز مانده` : "منقضی"}</ToneBadge></dd></>)}
      </dl>
      <div className="flex flex-wrap gap-2">
        {(unitActions[str(unit, "status")] ?? []).map((item) => <Button key={item.path} variant="soft" className="h-9 px-3 text-xs" onClick={() => void run(item.path)}>{item.label}</Button>)}
      </div>
      <ol className="grid gap-1">
        {rows(unit, "events").map((event) => <li key={str(event, "id")} className="flex justify-between gap-2 rounded-lg border border-border p-2"><b>{str(event, "kind")}</b><span className="text-fg-muted">{str(event, "note")}</span><span>{formatDateTime(str(event, "created_at"))}</span></li>)}
      </ol>
    </div>
  );
}

const columns: Column[] = [
  { key: "serial", label: "سریال / IMEI", primary: true, className: "font-mono text-xs", render: (row) => <span dir="ltr">{str(row, "serial")}</span> },
  { key: "product_title", label: "کالا", render: (row) => lineTitle(row, "product_title") },
  { key: "status", label: "وضعیت", render: (row) => <ToneBadge tone={statusTone[str(row, "status")] ?? "neutral"}>{str(row, "status_label")}</ToneBadge> },
  { key: "cost", label: "قیمت خرید", hideOnMobile: true, render: (row) => formatToman(num(row, "cost")) },
  { key: "warranty_ends_on", label: "گارانتی تا", hideOnMobile: true, render: (row) => (str(row, "warranty_ends_on") ? formatDay(str(row, "warranty_ends_on")) : "—") },
];

/** Every serial/IMEI-tracked device: search by serial or buyer mobile, warranty, history and status changes. */
export function UnitsScreen() {
  const [status, setStatus] = useListParam("status");
  const [viewing, setViewing] = useState<Row | null>(null);
  const [trading, setTrading] = useState(false);
  const [version, setVersion] = useState(0);
  const refresh = () => {
    setViewing(null);
    setTrading(false);
    setVersion((v) => v + 1);
  };
  return (
    <div>
      <PageHeader title="دستگاه‌های سریال‌دار" description="هر دستگاه با سریال/IMEI، قیمت خرید و گارانتی خودش. برای بررسی گارانتی، سریال یا موبایل خریدار را جستجو کنید." actions={<Button onClick={() => setTrading(true)}>خرید گوشی از مشتری</Button>} />
      <ResourceList
        key={version} endpoint="inventory/units/" columns={columns} searchable onRowClick={setViewing} params={{ status: status || undefined }}
        filters={<FilterSelect label="وضعیت" value={status} options={unitStatusOptions} onChange={setStatus} />}
      />
      <Modal open={viewing !== null} onClose={() => setViewing(null)} title={viewing ? `دستگاه ${str(viewing, "serial")}` : ""}>
        {viewing && <UnitDetail unit={viewing} onChanged={refresh} />}
      </Modal>
      <Modal open={trading} onClose={() => setTrading(false)} title="خرید دستگاه دست‌دوم از مشتری" wide>
        <ResourceForm fields={tradeInFields} endpoint="inventory/units/" row={null} submit={{ method: "POST", path: "inventory/units/trade-in/" }} onSaved={refresh} submitLabel="ثبت خرید" />
      </Modal>
    </div>
  );
}
