"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import { formatNumber } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { Column } from "@/features/admin/components/ui/data-table";
import { DataTable } from "@/features/admin/components/ui/data-table";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";
import { trialBalanceTour } from "@/features/accounting/lib/tours";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { adminGetAny, downloadUrl } from "@/features/admin/lib/api";
import { num, str } from "@/features/admin/lib/row";
import { useOptions } from "@/features/admin/lib/use-options";

const reportSchema = z.object({
  rows: z.array(z.record(z.string(), z.unknown())),
  total_debit: z.number(),
  total_credit: z.number(),
});
type Report = z.infer<typeof reportSchema>;

const columns: Column[] = [
  { key: "code", label: "کد", className: "font-mono text-xs", render: (row) => <span dir="ltr">{str(row, "code")}</span> },
  { key: "name", label: "سرفصل", primary: true },
  { key: "debit", label: "گردش بدهکار", render: (row) => formatNumber(num(row, "debit")) },
  { key: "credit", label: "گردش بستانکار", render: (row) => formatNumber(num(row, "credit")) },
  { key: "balance", label: "مانده", render: (row) => formatNumber(num(row, "balance")) },
];
const yearSource = { path: "accounting/fiscal-years/", valueKey: "id", labelKey: "year" };

/** Trial balance of a fiscal year; the two totals must always match. */
export function TrialBalanceScreen() {
  const tour = useTour(trialBalanceTour);
  const years = useOptions(yearSource);
  const [selected, setSelected] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const yearId = selected || years[0]?.value || "";
  useEffect(() => {
    if (!yearId) return;
    let active = true;
    void adminGetAny(`accounting/fiscal-years/${yearId}/trial-balance/`, reportSchema).then((result) => active && setReport(result.ok ? result.data : null));
    return () => {
      active = false;
    };
  }, [yearId]);
  return (
    <div>
      <PageHeader title="تراز آزمایشی" description="مجموع بدهکار و بستانکار باید همیشه برابر باشد." actions={<><TourHelpButton tour={tour} />{yearId && <a href={downloadUrl("accounting/reports/export/trial-balance/", { fiscal_year: yearId })}><Button variant="soft"><Download className="size-4" aria-hidden />خروجی اکسل (CSV)</Button></a>}</>} />
      <div data-tour="trial-year" className="mb-3 max-w-xs"><Select label="سال مالی" value={yearId} onChange={setSelected} options={years} placeholder="انتخاب سال" /></div>
      <div data-tour="trial-table"><DataTable columns={columns} rows={report?.rows ?? []} loading={yearId !== "" && report === null} /></div>
      <Tour tour={tour} />
      {report && <p className="mt-3 text-sm">جمع بدهکار: <b>{formatNumber(report.total_debit)}</b> — جمع بستانکار: <b>{formatNumber(report.total_credit)}</b></p>}
    </div>
  );
}
