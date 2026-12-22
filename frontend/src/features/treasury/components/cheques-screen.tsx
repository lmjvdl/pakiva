"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDay, formatToman } from "@/lib/format";
import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import type { Column } from "@/features/admin/components/ui/data-table";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { Modal } from "@/features/admin/components/ui/modal";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge, type Tone } from "@/features/admin/components/ui/tone-badge";
import type { Row } from "@/features/admin/lib/api";
import { useListParam } from "@/features/admin/lib/list-url";
import { num, rows, str } from "@/features/admin/lib/row";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";
import { chequesTour } from "@/features/accounting/lib/tours";
import { chequeActions, chequeCreateFields, chequeDirectionOptions, chequeStatusOptions, type ChequeAction } from "@/features/treasury/lib/cheque-config";

type Dialog = { type: "new"; direction: "received" | "issued" } | { type: "action"; cheque: Row; action: ChequeAction } | { type: "history"; cheque: Row } | null;

const statusTone: Record<string, Tone> = { in_hand: "primary", deposited: "warning", cleared: "success", paid: "success", bounced: "danger", endorsed: "neutral", returned: "neutral", cancelled: "neutral", issued: "primary" };

/** Cheques and promissory notes, received and issued, with the next-step buttons of each status. */
export function ChequesScreen() {
  const [direction, setDirection] = useListParam("direction");
  const [status, setStatus] = useListParam("status");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [version, setVersion] = useState(0);
  const tour = useTour(chequesTour);
  const close = () => setDialog(null);
  const done = () => {
    close();
    setVersion((v) => v + 1);
  };
  const columns: Column[] = [
    { key: "number", label: "شماره", primary: true, render: (row) => <span><b>{str(row, "number")}</b><span className="block text-xs text-fg-muted">{str(row, "kind_label")} {str(row, "direction_label")}</span></span> },
    { key: "party_name", label: "طرف‌حساب" },
    { key: "amount", label: "مبلغ", render: (row) => formatToman(num(row, "amount")) },
    { key: "due_date", label: "سررسید", render: (row) => formatDay(str(row, "due_date")) },
    { key: "status", label: "وضعیت", render: (row) => <ToneBadge tone={statusTone[str(row, "status")] ?? "neutral"}>{str(row, "status_label")}</ToneBadge> },
    {
      key: "actions", label: "",
      render: (row) => (
        <span className="flex flex-wrap gap-1">
          {(chequeActions[str(row, "status")] ?? []).map((item) => <Button key={item.path} variant="ghost" className="h-8 px-2 text-xs" onClick={() => setDialog({ type: "action", cheque: row, action: item })}>{item.label}</Button>)}
          <Button variant="ghost" className="h-8 px-2 text-xs" onClick={() => setDialog({ type: "history", cheque: row })}>تاریخچه</Button>
        </span>
      ),
    },
  ];
  return (
    <div>
      <PageHeader
        title="چک و سفته"
        description="هر تغییر وضعیت (واگذاری به بانک، وصول، برگشت، خرج...) خودکار سند حسابداری می‌سازد."
        actions={<><TourHelpButton tour={tour} /><Button data-tour="cheque-new" onClick={() => setDialog({ type: "new", direction: "received" })}>ثبت چک دریافتی</Button><Button variant="soft" onClick={() => setDialog({ type: "new", direction: "issued" })}>ثبت چک پرداختی</Button></>}
      />
      <div data-tour="cheques-table">
      <ResourceList
        key={version} endpoint="treasury/cheques/" columns={columns} searchable params={{ direction: direction || undefined, status: status || undefined }}
        filters={<><FilterSelect label="نوع" value={direction} options={chequeDirectionOptions} onChange={setDirection} /><FilterSelect label="وضعیت" value={status} options={chequeStatusOptions} onChange={setStatus} /></>}
      />
      </div>
      <Tour tour={tour} />
      <Modal open={dialog?.type === "new"} onClose={close} title={dialog?.type === "new" && dialog.direction === "issued" ? "ثبت چک پرداختی" : "ثبت چک دریافتی"} wide>
        {dialog?.type === "new" && <ResourceForm fields={chequeCreateFields(dialog.direction)} endpoint="treasury/cheques/" row={null} defaults={{ direction: dialog.direction, kind: "cheque" }} onSaved={done} submitLabel="ثبت" />}
      </Modal>
      <Modal open={dialog?.type === "action"} onClose={close} title={dialog?.type === "action" ? dialog.action.label : ""}>
        {dialog?.type === "action" && <ResourceForm fields={dialog.action.fields} endpoint="treasury/cheques/" row={null} submit={{ method: "POST", path: `treasury/cheques/${str(dialog.cheque, "id")}/${dialog.action.path}/` }} onSaved={done} submitLabel="ثبت" />}
      </Modal>
      <Modal open={dialog?.type === "history"} onClose={close} title="تاریخچه چک">
        {dialog?.type === "history" && (
          <ol className="grid gap-2 text-sm">
            {rows(dialog.cheque, "events").map((event) => (
              <li key={str(event, "id")} className="flex flex-wrap justify-between gap-2 rounded-xl border border-border p-3">
                <b>{str(event, "to_label")}</b><span>{formatDay(str(event, "date"))}</span><span className="text-fg-muted">سند {str(event, "entry_number")}{str(event, "note") && ` — ${str(event, "note")}`}</span>
              </li>
            ))}
          </ol>
        )}
      </Modal>
    </div>
  );
}
