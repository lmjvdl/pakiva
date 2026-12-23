"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { variantLabel } from "@/lib/variant-label";
import { Card } from "@/features/admin/components/ui/card";
import type { Column } from "@/features/admin/components/ui/data-table";
import { DataTable } from "@/features/admin/components/ui/data-table";
import { ListLink } from "@/features/admin/components/ui/list-link";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { adminAction } from "@/features/admin/lib/api";
import { num, rows as rowsOf, str } from "@/features/admin/lib/row";
import { useAdminRow } from "@/features/admin/lib/use-admin-row";
import { ReturnActionBar } from "@/features/admin/resources/returns/return-action-bar";
import { adminPhotoHref, returnStatusTone } from "@/features/admin/resources/returns/return-options";
import { fieldClass } from "@/features/community/lib/field-class";
import { formatDateTime, formatNumber, formatToman } from "@/lib/format";

const faultLabel: Record<string, string> = { store: "کوتاهی فروشگاه", customer: "انتخاب مشتری" };

const columns: Column[] = [
  { key: "title", label: "کالا", render: (r) => <span>{str(r, "title")}{variantLabel(str(r, "option_name"), str(r, "color_name")) && ` — ${variantLabel(str(r, "option_name"), str(r, "color_name"))}`}</span> },
  { key: "quantity", label: "تعداد", render: (r) => formatNumber(num(r, "quantity")) },
  { key: "unit_price", label: "قیمت واحد", render: (r) => formatToman(num(r, "unit_price")) },
  { key: "reason_title", label: "دلیل", render: (r) => <span className="text-xs">{str(r, "reason_title")} <span className="text-fg-muted">({faultLabel[str(r, "reason_fault")] ?? ""})</span>{str(r, "note") && <span className="block text-fg-muted">{str(r, "note")}</span>}</span> },
  { key: "accepted_quantity", label: "پذیرفته / انبار", render: (r) => (r.accepted_quantity === null ? "—" : `${formatNumber(num(r, "accepted_quantity"))} / ${formatNumber(num(r, "restocked_quantity"))}`) },
];

function AdminNote({ id, initial, onSaved }: { id: string; initial: string; onSaved: () => void }) {
  const [text, setText] = useState(initial);
  const save = async () => {
    const result = await adminAction("PATCH", `returns/requests/${id}/note/`, { admin_note: text });
    if (result.ok) onSaved();
  };
  return (
    <Card title="یادداشت داخلی (برای مشتری نمایش داده نمی‌شود)">
      <textarea rows={3} value={text} onChange={(event) => setText(event.target.value)} aria-label="یادداشت داخلی" className={fieldClass} />
      <Button variant="soft" onClick={save} className="mt-2">ذخیره‌ی یادداشت</Button>
    </Card>
  );
}

/** Staff page of one return request: who, what, evidence, timeline and the next step. */
export function ReturnDetailScreen({ id }: { id: string }) {
  const [version, setVersion] = useState(0);
  const { data: request } = useAdminRow(`returns/requests/${id}/`, { v: String(version) });
  if (!request) return <p className="text-sm text-fg-muted">در حال بارگذاری...</p>;
  const reload = () => setVersion((v) => v + 1);
  const status = str(request, "status");
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={`مرجوعی ${str(request, "number")}`} description={formatDateTime(str(request, "created_at"))}
        actions={<ListLink href="/admin/returns" className="text-sm text-primary-ink">بازگشت به لیست</ListLink>}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <DataTable columns={columns} rows={rowsOf(request, "items")} />
          {str(request, "customer_note") && <Card title="توضیح مشتری"><p className="text-sm leading-7 whitespace-pre-line">{str(request, "customer_note")}</p></Card>}
          {rowsOf(request, "photos").length > 0 && (
            <Card title="تصاویر مشتری">
              <ul className="flex flex-wrap gap-2">
                {rowsOf(request, "photos").map((photo) => (
                  <li key={num(photo, "id")}>
                    <a href={adminPhotoHref(str(photo, "url"))} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element -- authenticated same-origin image */}
                      <img src={adminPhotoHref(str(photo, "url"))} alt={str(photo, "original_name")} className="size-24 rounded-xl border border-border object-cover" />
                    </a>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <AdminNote key={`${id}-${version}`} id={id} initial={str(request, "admin_note")} onSaved={reload} />
        </div>
        <div className="flex flex-col gap-4">
          <Card title="وضعیت">
            <div className="flex flex-col gap-2 text-sm">
              <ToneBadge tone={returnStatusTone[status] ?? "neutral"}>{str(request, "status_label")}</ToneBadge>
              <p className="text-xs text-fg-muted">سفارش <Link href={`/admin/orders/${str(request, "order_id")}`} className="font-mono text-primary-ink">{str(request, "order_number")}</Link> · مشتری <span className="font-mono">{str(request, "customer_mobile")}</span></p>
              {str(request, "return_tracking_code") && <p className="text-xs">کد رهگیری ارسال مشتری: <b dir="ltr">{str(request, "return_tracking_code")}</b></p>}
              {str(request, "admin_response") && <p className="rounded-xl bg-surface-sunken p-2 text-xs whitespace-pre-line">{str(request, "admin_response")}</p>}
              {str(request, "refund_iban") && <p className="text-xs">شبا: <b dir="ltr" className="font-mono">{str(request, "refund_iban")}</b> {str(request, "refund_holder")}</p>}
              {status === "refunded" && <p className="text-xs">واریز‌شده: <b>{formatToman(num(request, "refund_amount"))}</b> · پیگیری <b dir="ltr">{str(request, "refund_reference")}</b></p>}
            </div>
          </Card>
          <ReturnActionBar request={request} onChanged={reload} />
          <Card title="تاریخچه">
            <ol className="flex flex-col gap-1.5 text-xs">
              {rowsOf(request, "timeline").map((event) => <li key={`${str(event, "status")}-${str(event, "created_at")}`} className="flex justify-between gap-2"><span>{str(event, "label")}</span><span className="text-fg-muted">{formatDateTime(str(event, "created_at"))}</span></li>)}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
