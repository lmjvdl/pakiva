import { formatNumber, formatToman, toPersianDigits } from "@/lib/format";
import { Banks, Facts, Letterhead, PaperFooter, Section, Signatures, TitleBar } from "@/features/documents/components/paper-parts";
import { tomanInWords } from "@/features/documents/lib/number-words";
import type { InvoiceDoc } from "@/features/documents/lib/schemas";

const cell = "border border-fg px-2 py-1";

function Lines({ doc }: { doc: InvoiceDoc }) {
  return (
    <table className="w-full border-collapse border-2 border-fg text-sm">
      <thead>
        <tr className="bg-fg text-surface">{["ردیف", "شرح کالا", "تعداد", "قیمت واحد (تومان)", "جمع (تومان)"].map((title) => <th key={title} className={`${cell} text-center`}>{title}</th>)}</tr>
      </thead>
      <tbody>
        {doc.lines.map((line, index) => (
          <tr key={`${line.title}${index}`} className={`break-inside-avoid ${index % 2 === 1 ? "bg-surface-sunken" : ""}`}>
            <td className={`${cell} w-12 text-center`}>{formatNumber(index + 1)}</td>
            <td className={`${cell} font-bold`}>{line.title}{line.color && ` — ${line.color}`}{line.insurance > 0 && <span className="block text-xs font-normal">شامل بیمه: {formatToman(line.insurance)}</span>}</td>
            <td className={`${cell} w-16 text-center`}>{formatNumber(line.quantity)}</td>
            <td className={`${cell} w-36 text-center`}>{formatNumber(line.unit_price)}</td>
            <td className={`${cell} w-36 text-center font-bold`}>{formatNumber(line.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Totals({ doc }: { doc: InvoiceDoc }) {
  const { invoice, tax } = doc;
  const goods = doc.lines.reduce((sum, line) => sum + line.total, 0);
  const rows: [string, number, boolean][] = [["جمع کالاها", goods, false]];
  if (invoice.discount > 0) rows.push(["تخفیف", -invoice.discount, false]);
  if (invoice.shipping > 0) rows.push(["هزینه ارسال", invoice.shipping, false]);
  if (tax.enabled) rows.push([`مالیات بر ارزش افزوده (${toPersianDigits(tax.percent)}٪، مندرج در مبلغ)`, invoice.vat, false]);
  rows.push(["مبلغ قابل پرداخت", invoice.total, true]);
  return (
    <div className="mt-2 flex break-inside-avoid items-start gap-3">
      <p className="flex-1 border border-fg px-3 py-2 text-sm">مبلغ به حروف: <b>{tomanInWords(invoice.total)}</b></p>
      <dl className="w-72 border-2 border-fg text-sm">
        {rows.map(([label, value, strong]) => (
          <div key={label} className={`flex justify-between gap-2 border-b border-border px-3 py-1 last:border-b-0 ${strong ? "bg-fg font-black text-surface" : ""}`}>
            <dt>{label}</dt><dd>{formatNumber(value)}</dd>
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
