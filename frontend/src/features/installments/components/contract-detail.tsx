"use client";

import { Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { formatDay, formatToman } from "@/lib/format";
import { ToneBadge, type Tone } from "@/features/admin/components/ui/tone-badge";
import { adminGetAny, type Row } from "@/features/admin/lib/api";
import { num, rows, str } from "@/features/admin/lib/row";

const quoteSchema = z.object({ remaining: z.number(), unearned_profit: z.number(), discount: z.number(), payable: z.number() });
type Quote = z.infer<typeof quoteSchema>;

const tone: Record<string, Tone> = { pending: "neutral", partial: "warning", paid: "success" };

interface ContractDetailProps {
  contract: Row;
  onCollect: () => void;
  onSettle: () => void;
}

/** One contract: totals, early-settlement quote and the installment schedule. */
export function ContractDetail({ contract, onCollect, onSettle }: ContractDetailProps) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const active = str(contract, "status") === "active";
  useEffect(() => {
    if (!active) return;
    let live = true;
    void adminGetAny(`installments/contracts/${str(contract, "id")}/settlement-quote/`, quoteSchema).then((result) => live && setQuote(result.ok ? result.data : null));
    return () => {
      live = false;
    };
  }, [contract, active]);
  const totals: [string, number][] = [
    ["قیمت نقدی", num(contract, "cash_price")], ["پیش‌پرداخت", num(contract, "down_payment")], ["اصل بدهی", num(contract, "principal")],
    ["سود اقساط", num(contract, "profit_total")], ["جمع اقساط", num(contract, "total_payable")], ["پرداخت‌شده", num(contract, "paid_total")],
  ];
  return (
    <div className="grid gap-4">
      <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
        {totals.map(([label, value]) => <div key={label} className="rounded-xl border border-border p-3"><dt className="text-fg-muted">{label}</dt><dd className="font-semibold">{formatToman(value)}</dd></div>)}
      </dl>
      {quote && <p className="rounded-xl bg-surface-muted p-3 text-sm">تسویه امروز: {formatToman(quote.payable)} (مانده {formatToman(quote.remaining)}، بخشودگی سود {formatToman(quote.discount)})</p>}
      {active && <div className="flex gap-2"><Button onClick={onCollect}>دریافت قسط</Button><Button variant="soft" onClick={onSettle}>تسویه زودتر از موعد</Button></div>}
      <a href={`/admin/print/contract/${str(contract, "id")}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary-ink"><Printer className="size-4" aria-hidden />چاپ برگه قرارداد و جدول اقساط</a>
      <ol className="grid gap-2 text-sm">
        {rows(contract, "installments").map((item) => (
          <li key={str(item, "id")} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
            <b>قسط {str(item, "number")}</b><span>{formatDay(str(item, "due_date"))}</span><span>{formatToman(num(item, "amount"))}</span>
            <ToneBadge tone={tone[str(item, "status")] ?? "neutral"}>{str(item, "status_label")}</ToneBadge>
          </li>
        ))}
      </ol>
    </div>
  );
}
