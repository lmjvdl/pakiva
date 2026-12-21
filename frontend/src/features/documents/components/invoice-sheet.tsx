import { formatNumber, formatToman, toPersianDigits } from "@/lib/format";
import { DataTable, type Column } from "@/features/documents/components/data-table";
import { usePaper } from "@/features/documents/components/paper-context";
import { Banks, Facts, Letterhead, PaperFooter, Section, Signatures, TitleBar } from "@/features/documents/components/paper-parts";
import { tomanInWords } from "@/features/documents/lib/number-words";
import type { InvoiceDoc } from "@/features/documents/lib/schemas";

const columns: Column<InvoiceDoc["lines"][number]>[] = [
  { header: "ردیف", cell: (_, index) => formatNumber(index + 1), compact: true, tableOnly: true },
  {
    header: "شرح کالا", primary: true,
    cell: (line) => <>{line.title}{line.color && ` — ${line.color}`}{line.insurance > 0 && <span className="block text-xs font-normal">شامل بیمه: {formatToman(line.insurance)}</span>}</>,
  },
  { header: "تعداد", cell: (line) => formatNumber(line.quantity), compact: true },
  { header: "قیمت واحد (تومان)", cell: (line) => formatNumber(line.unit_price), compact: true },
  { header: "جمع (تومان)", cell: (line) => formatNumber(line.total), compact: true, bold: true },
];

function Lines({ doc }: { doc: InvoiceDoc }) {
  return <DataTable columns={columns} rows={doc.lines} rowKey={(line, index) => `${line.title}${index}`} />;
}

function Totals({ doc }: { doc: InvoiceDoc }) {
  const { invoice, tax } = doc;
  const { stacked } = usePaper();
  const goods = doc.lines.reduce((sum, line) => sum + line.total, 0);
  const rows: [string, number, boolean][] = [["جمع کالاها", goods, false]];
  if (invoice.discount > 0) rows.push(["تخفیف", -invoice.discount, false]);
  if (invoice.shipping > 0) rows.push(["هزینه ارسال", invoice.shipping, false]);
  if (tax.enabled) rows.push([`مالیات بر ارزش افزوده (${toPersianDigits(tax.percent)}٪، مندرج در مبلغ)`, invoice.vat, false]);
  rows.push(["مبلغ قابل پرداخت", invoice.total, true]);
  return (
    <div className={`mt-2 flex break-inside-avoid gap-3 ${stacked ? "flex-col" : "items-start"}`}>
      <p className="min-w-0 flex-1 border border-fg px-3 py-2 text-sm [overflow-wrap:anywhere]">مبلغ به حروف: <b>{tomanInWords(invoice.total)}</b></p>
      <dl className={`border-2 border-fg text-sm ${stacked ? "w-full" : "w-72 shrink-0"}`}>
        {rows.map(([label, value, strong]) => (
          <div key={label} className={`flex justify-between gap-2 border-b border-border px-3 py-1 last:border-b-0 ${strong ? "bg-fg font-black text-surface" : ""}`}>
            <dt className="min-w-0 [overflow-wrap:anywhere]">{label}</dt><dd className="shrink-0">{formatNumber(value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Sales invoice for an online order or an over-the-counter sale. */
export function InvoiceSheet({ doc }: { doc: InvoiceDoc }) {
  const { buyer, store } = doc;
  return (
    <>
      <Letterhead store={store} />
      <TitleBar title={doc.tax.enabled ? "صورت‌حساب فروش کالا" : "فاکتور فروش"} number={doc.invoice.number} date={doc.invoice.date} />
      <Section title="مشخصات خریدار">
        <Facts columns={2} rows={[["نام", buyer.name], ["شماره موبایل", toPersianDigits(buyer.mobile)], ["نشانی", buyer.address], ["کد پستی", toPersianDigits(buyer.postal_code)]]} />
        {buyer.name === "" && <p className="mt-1 h-10 border border-fg px-2 text-xs text-fg-muted">نام و نشانی خریدار:</p>}
      </Section>
      <Section title="اقلام"><Lines doc={doc} /></Section>
      <Totals doc={doc} />
      <Banks banks={doc.banks} />
      <Signatures labels={["فروشنده", "خریدار"]} />
      <PaperFooter note={store.footer_note} website={store.website} />
    </>
  );
}
