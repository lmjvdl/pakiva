"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { Select } from "@/components/ui/select";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { downloadUrl } from "@/features/admin/lib/api";
import { useOptions } from "@/features/admin/lib/use-options";
import { SectionTable, TotalLine } from "@/features/accounting/components/report-parts";
import { useReport } from "@/features/accounting/lib/use-report";
import { formatNumber, formatToman } from "@/lib/format";

const section = z.object({ title: z.string(), rows: z.array(z.object({ code: z.string(), name: z.string(), balance: z.number() })) });
const incomeSchema = z.object({ revenue: section, cost: section, expense: section, revenue_total: z.number(), cost_total: z.number(), expense_total: z.number(), gross_profit: z.number(), net_profit: z.number() });
const balanceSchema = z.object({ assets: section, liabilities: section, equity: section, period_profit: z.number(), assets_total: z.number(), liabilities_total: z.number(), equity_total: z.number(), balanced: z.boolean() });
const vatSchema = z.object({ output_vat: z.number(), input_vat: z.number(), payable: z.number() });
const agingSchema = z.object({ outstanding: z.number(), overdue: z.number(), active_contracts: z.number(), buckets: z.array(z.object({ bucket: z.string(), count: z.number(), amount: z.number() })) });
const ledgerSchema = z.object({ opening: z.number(), rows: z.array(z.object({ date: z.string(), entry_number: z.number(), description: z.string(), party: z.string(), debit: z.number(), credit: z.number(), balance: z.number() })) });

const reportOptions = [
  { value: "income", label: "سود و زیان" }, { value: "balance", label: "ترازنامه" }, { value: "vat", label: "مالیات بر ارزش افزوده" },
  { value: "aging", label: "سن مطالبات اقساطی" }, { value: "ledger", label: "دفتر معین" },
];
const bucketLabels: Record<string, string> = { current: "هنوز نرسیده", "1_30": "۱ تا ۳۰ روز", "31_60": "۳۱ تا ۶۰ روز", "61_90": "۶۱ تا ۹۰ روز", over_90: "بیش از ۹۰ روز" };
const yearSource = { path: "accounting/fiscal-years/", valueKey: "id", labelKey: "year" };
const accountSource = { path: "accounting/accounts/", valueKey: "code", labelKey: "name" };

function Income({ year }: { year: string }) {
  const { data } = useReport(year ? `accounting/reports/income-statement/?fiscal_year=${year}` : null, incomeSchema);
  if (!data) return null;
  return (
    <div className="grid gap-3">
      <SectionTable section={data.revenue} /><TotalLine label="جمع درآمد خالص" value={data.revenue_total} />
      <SectionTable section={data.cost} /><TotalLine label="سود ناخالص" value={data.gross_profit} />
      <SectionTable section={data.expense} /><TotalLine label="سود (زیان) خالص" value={data.net_profit} strong />
    </div>
  );
}

function Balance({ year }: { year: string }) {
  const { data } = useReport(year ? `accounting/reports/balance-sheet/?fiscal_year=${year}` : null, balanceSchema);
  if (!data) return null;
  return (
    <div className="grid gap-3">
      <SectionTable section={data.assets} /><TotalLine label="جمع دارایی‌ها" value={data.assets_total} />
      <SectionTable section={data.liabilities} /><TotalLine label="جمع بدهی‌ها" value={data.liabilities_total} />
      <SectionTable section={data.equity} /><TotalLine label="سود (زیان) دوره" value={data.period_profit} /><TotalLine label="جمع حقوق صاحبان سرمایه" value={data.equity_total} />
      <p className="text-sm">{data.balanced ? "ترازنامه متعادل است." : "ترازنامه متعادل نیست؛ سندها را بررسی کنید."}</p>
    </div>
  );
}

function Vat({ year }: { year: string }) {
  const { data } = useReport(year ? `accounting/reports/vat/?fiscal_year=${year}` : null, vatSchema);
  if (!data) return null;
  return <div className="grid gap-2"><TotalLine label="مالیات فروش (دریافتی)" value={data.output_vat} /><TotalLine label="مالیات خرید (قابل کسر)" value={data.input_vat} /><TotalLine label="مالیات قابل پرداخت" value={data.payable} strong /></div>;
}

function Aging() {
  const { data } = useReport("installments/portfolio/", agingSchema);
  if (!data) return null;
  return (
    <div className="grid gap-2">
      <TotalLine label={`مانده اقساط (${formatNumber(data.active_contracts)} قرارداد فعال)`} value={data.outstanding} />
      {data.buckets.map((b) => <p key={b.bucket} className="flex justify-between rounded-xl border border-border px-4 py-2 text-sm"><span>{bucketLabels[b.bucket] ?? b.bucket} ({formatNumber(b.count)} قسط)</span><span>{formatToman(b.amount)}</span></p>)}
      <TotalLine label="جمع معوق" value={data.overdue} strong />
    </div>
  );
}

function Ledger() {
  const accounts = useOptions(accountSource);
  const [code, setCode] = useState("");
  const { data } = useReport(code ? `accounting/reports/ledger/?account=${code}` : null, ledgerSchema);
  return (
    <div className="grid gap-3">
      <div className="max-w-xs"><Select label="حساب" value={code} onChange={setCode} options={accounts} placeholder="انتخاب حساب" /></div>
      {code && <a href={downloadUrl("accounting/reports/export/ledger/", { account: code })} className="inline-flex items-center gap-1 text-sm text-primary-ink"><Download className="size-4" aria-hidden />خروجی اکسل (CSV)</a>}
      {data && (
        <ul className="grid gap-1 text-sm">
          {data.rows.map((row) => <li key={`${row.entry_number}-${row.debit}-${row.credit}-${row.balance}`} className="flex flex-wrap justify-between gap-2 rounded-xl border border-border p-2"><span>سند {formatNumber(row.entry_number)}</span><span>{row.description}</span><span>بدهکار {formatNumber(row.debit)}</span><span>بستانکار {formatNumber(row.credit)}</span><b>{formatNumber(row.balance)}</b></li>)}
        </ul>
      )}
    </div>
  );
}

/** Financial reports: income statement, balance sheet, VAT, installment aging and the account ledger. */
export function ReportsScreen() {
  const years = useOptions(yearSource);
  const [selected, setSelected] = useState("");
  const [report, setReport] = useState("income");
  const year = selected || years[0]?.value || "";
  return (
    <div>
      <PageHeader title="گزارش‌های مالی" description="همه‌ی گزارش‌ها از اسناد ثبت‌شده ساخته می‌شوند و نیازی به ورود اطلاعات جدید نیست." />
      <div className="mb-4 grid max-w-xl gap-3 sm:grid-cols-2">
        <Select label="گزارش" value={report} onChange={setReport} options={reportOptions} />
        {report !== "aging" && report !== "ledger" && <Select label="سال مالی" value={year} onChange={setSelected} options={years} placeholder="انتخاب سال" />}
      </div>
      {report === "income" && <Income year={year} />}
      {report === "balance" && <Balance year={year} />}
      {report === "vat" && <Vat year={year} />}
      {report === "aging" && <Aging />}
      {report === "ledger" && <Ledger />}
    </div>
  );
}
