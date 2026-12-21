"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDay, formatNumber, formatToman } from "@/lib/format";
import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import type { Column } from "@/features/admin/components/ui/data-table";
import { Modal } from "@/features/admin/components/ui/modal";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";
import { entriesTour } from "@/features/accounting/lib/tours";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import type { Row } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";
import { bool, num, rows, str } from "@/features/admin/lib/row";
import { EntryForm } from "@/features/accounting/components/entry-form";

const reverseFields: FieldDef[] = [
  { name: "date", label: "تاریخ سند معکوس", kind: "date", required: true },
  { name: "reason", label: "دلیل برگشت", kind: "text", required: true, span: 2 },
];

const columns: Column[] = [
  { key: "number", label: "شماره", primary: true, render: (row) => <b>{formatNumber(num(row, "number"))}</b> },
  { key: "date", label: "تاریخ", render: (row) => formatDay(str(row, "date")) },
  { key: "description", label: "شرح" },
  { key: "total", label: "مبلغ", render: (row) => formatToman(num(row, "total")) },
  {
    key: "state", label: "وضعیت",
    render: (row) => (bool(row, "is_reversed") ? <ToneBadge tone="warning">معکوس‌شده</ToneBadge> : row.reversal_of ? <ToneBadge tone="neutral">سند معکوس</ToneBadge> : <ToneBadge tone="success">ثبت‌شده</ToneBadge>),
  },
];

function EntryDetail({ entry, onReverse }: { entry: Row; onReverse: () => void }) {
  const canReverse = !bool(entry, "is_reversed") && !entry.reversal_of;
  return (
    <div className="grid gap-4">
      <p className="text-sm text-fg-muted">{str(entry, "description")}</p>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-surface-sunken text-fg-muted"><tr><th className="p-2 text-start">سرفصل</th><th className="p-2 text-start">بدهکار</th><th className="p-2 text-start">بستانکار</th></tr></thead>
          <tbody>
            {rows(entry, "lines").map((line) => (
              <tr key={str(line, "id")} className="border-t border-border">
                <td className="p-2">{str(line, "account_code")} — {str(line, "account_name")}</td>
                <td className="p-2">{num(line, "debit") ? formatNumber(num(line, "debit")) : "—"}</td>
                <td className="p-2">{num(line, "credit") ? formatNumber(num(line, "credit")) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canReverse && <Button variant="soft" className="justify-self-start" onClick={onReverse}>برگشت سند</Button>}
    </div>
  );
}

/** Journal: browse posted entries, add a manual one, reverse a wrong one. Entries are never edited. */
export function EntriesScreen() {
  const tour = useTour(entriesTour);
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<Row | null>(null);
  const [reversing, setReversing] = useState<Row | null>(null);
  const [version, setVersion] = useState(0);
  const done = () => {
    setCreating(false);
    setViewing(null);
    setReversing(null);
    setVersion((v) => v + 1);
  };
  return (
    <div>
      <PageHeader title="اسناد حسابداری" description="اسناد ثبت‌شده قابل ویرایش یا حذف نیستند؛ اشتباه را با «برگشت سند» اصلاح کنید." actions={<><TourHelpButton tour={tour} /><Button data-tour="entry-new" onClick={() => setCreating(true)}><Plus className="size-4" />سند دستی</Button></>} />
      <div data-tour="entries-table"><ResourceList key={version} endpoint="accounting/entries/" columns={columns} searchable onRowClick={setViewing} /></div>
      <Tour tour={tour} />
      <Modal open={creating} onClose={() => setCreating(false)} title="سند حسابداری دستی" wide>
        <EntryForm onSaved={done} />
      </Modal>
      <Modal open={viewing !== null && reversing === null} onClose={() => setViewing(null)} title={viewing ? `سند شماره ${formatNumber(num(viewing, "number"))}` : ""}>
        {viewing && <EntryDetail entry={viewing} onReverse={() => setReversing(viewing)} />}
      </Modal>
      <Modal open={reversing !== null} onClose={() => setReversing(null)} title="برگشت سند">
        {reversing && (
          <ResourceForm fields={reverseFields} endpoint="accounting/entries/" row={null}
            submit={{ method: "POST", path: `accounting/entries/${str(reversing, "id")}/reverse/` }} onSaved={done} submitLabel="ثبت سند معکوس" />
        )}
      </Modal>
    </div>
  );
}
