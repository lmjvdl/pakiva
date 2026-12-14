"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { formatDay, formatNumber } from "@/lib/format";
import { DataTable, type Column } from "@/features/admin/components/ui/data-table";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { adminAction, adminGetAny } from "@/features/admin/lib/api";
import { bool, num, str } from "@/features/admin/lib/row";
import { useOptions } from "@/features/admin/lib/use-options";

const dataSchema = z.object({
  summary: z.object({ book_balance: z.number(), reconciled_balance: z.number(), unreconciled_count: z.number() }),
  lines: z.array(z.record(z.string(), z.unknown())),
});
type Data = z.infer<typeof dataSchema>;
const bankSource = { path: "treasury/bank-accounts/", labelKey: "name" };

/** Tick the bank-statement lines that match the books; the matched balance should equal the statement balance. */
export function ReconciliationScreen() {
  const banks = useOptions(bankSource);
  const [selected, setSelected] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const bankId = selected || banks[0]?.value || "";

  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!bankId) return;
    let active = true;
    void adminGetAny(`treasury/bank-accounts/${bankId}/lines/`, dataSchema).then((result) => active && setData(result.ok ? result.data : null));
    return () => {
      active = false;
    };
  }, [bankId, version]);

  const toggle = async (row: Record<string, unknown>) => {
    const result = await adminAction("POST", `treasury/bank-accounts/${bankId}/reconcile/`, { line_ids: [num(row, "id")], reconciled: !bool(row, "reconciled") });
    if (result.ok) setVersion((v) => v + 1);
  };
  const columns: Column[] = [
    { key: "date", label: "تاریخ", render: (row) => formatDay(str(row, "date")) },
    { key: "description", label: "شرح", primary: true },
    { key: "debit", label: "واریز", render: (row) => (num(row, "debit") ? formatNumber(num(row, "debit")) : "—") },
    { key: "credit", label: "برداشت", render: (row) => (num(row, "credit") ? formatNumber(num(row, "credit")) : "—") },
    {
      key: "reconciled", label: "تطبیق",
      render: (row) => (
        <Button variant={bool(row, "reconciled") ? "soft" : "ghost"} className="h-8 px-3 text-xs" onClick={() => void toggle(row)}>
          {bool(row, "reconciled") ? <ToneBadge tone="success">تطبیق‌شده</ToneBadge> : "تطبیق"}
        </Button>
      ),
    },
  ];
  return (
    <div>
      <PageHeader title="تطبیق بانکی" description="ردیف‌هایی را که در صورت‌حساب بانک دیده‌اید علامت بزنید؛ «مانده تطبیق‌شده» باید با مانده بانک برابر شود." />
      <div className="mb-3 max-w-xs"><Select label="حساب بانکی" value={bankId} onChange={setSelected} options={banks} placeholder="انتخاب حساب" /></div>
      {data && (
        <p className="mb-3 flex flex-wrap gap-4 text-sm">
          <span>مانده دفتر: <b>{formatNumber(data.summary.book_balance)}</b></span>
          <span>مانده تطبیق‌شده: <b>{formatNumber(data.summary.reconciled_balance)}</b></span>
          <span>تطبیق‌نشده: <b>{formatNumber(data.summary.unreconciled_count)}</b> ردیف</span>
        </p>
      )}
      <DataTable columns={columns} rows={data?.lines ?? []} loading={bankId !== "" && data === null} />
    </div>
  );
}
