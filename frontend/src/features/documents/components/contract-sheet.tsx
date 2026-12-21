import { formatDay, formatNumber, formatToman, toPersianDigits } from "@/lib/format";
import { DataTable, type Column } from "@/features/documents/components/data-table";
import { Banks, Facts, Letterhead, PaperFooter, Section, Signatures, TitleBar } from "@/features/documents/components/paper-parts";
import { tomanInWords } from "@/features/documents/lib/number-words";
import type { ContractDoc, StoreInfo } from "@/features/documents/lib/schemas";

type Installment = ContractDoc["installments"][number];
type Item = ContractDoc["items"][number];

const scheduleColumns: Column<Installment>[] = [
  { header: "قسط", cell: (item) => formatNumber(item.number), compact: true, bold: true, tableOnly: true },
  { header: "سررسید", cell: (item) => formatDay(item.due_date), primary: true },
  { header: "مبلغ (تومان)", cell: (item) => formatNumber(item.amount), compact: true, bold: true },
  { header: "تاریخ پرداخت", cell: () => null, blank: true },
  { header: "امضا / رسید", cell: () => null, blank: true },
];

const goodsColumns: Column<Item>[] = [
  { header: "ردیف", cell: (_, index) => formatNumber(index + 1), compact: true, tableOnly: true },
  { header: "شرح کالا", cell: (item) => <>{item.title}{item.color && ` — ${item.color}`}</>, primary: true },
  { header: "تعداد", cell: (item) => formatNumber(item.quantity), compact: true },
  { header: "قیمت نقدی واحد", cell: (item) => formatToman(item.unit_price), compact: true },
];

function Schedule({ doc }: { doc: ContractDoc }) {
  const total = doc.contract.total_payable;
  return (
    <DataTable
      columns={scheduleColumns}
      rows={doc.installments}
      rowKey={(item) => String(item.number)}
      footer={(stacked) => stacked ? (
        <div className="border-t-2 border-fg px-2 py-1 font-black"><p className="flex justify-between gap-2"><span>جمع اقساط</span><span>{formatNumber(total)}</span></p><p className="text-xs font-bold [overflow-wrap:anywhere]">{tomanInWords(total)}</p></div>
      ) : (
        <tr className="font-black"><td className="border border-fg px-2 py-1" colSpan={2}>جمع اقساط</td><td className="whitespace-nowrap border border-fg px-2 py-1 text-center">{formatNumber(total)}</td><td className="border border-fg px-2 py-1 [overflow-wrap:anywhere]" colSpan={2}>{tomanInWords(total)}</td></tr>
      )}
    />
  );
}

function Goods({ doc }: { doc: ContractDoc }) {
  return <DataTable columns={goodsColumns} rows={doc.items} rowKey={(item, index) => `${item.title}${index}`} headerClassName="bg-surface-sunken" />;
}

function Summary({ doc }: { doc: ContractDoc }) {
  const { contract } = doc;
  const percent = (value: string) => `${toPersianDigits(value)}٪`;
  return (
    <Facts
      columns={4}
      rows={[
        ["قیمت نقدی", formatToman(contract.cash_price)], ["پیش‌پرداخت", formatToman(contract.down_payment)], ["مانده‌ی اصل", formatToman(contract.principal)], ["سود اقساط", formatToman(contract.profit_total)],
        ["تعداد اقساط", `${formatNumber(contract.months)} ماه`], ["سررسید قسط اول", formatDay(contract.first_due_date)], ["جریمه دیرکرد (ماهانه)", percent(contract.late_monthly_percent)], ["بخشودگی سود در تسویه زودتر", percent(contract.early_discount_percent)],
      ]}
    />
  );
}

/** Installment contract sheet: parties, goods, summary, payment schedule, accounts, terms and signatures. */
export function ContractSheet({ doc }: { doc: ContractDoc }) {
  const store: StoreInfo = doc.store;
  return (
    <>
      <Letterhead store={store} />
      <TitleBar title="قرارداد و برگه اقساط فروش" number={doc.contract.number} date={doc.contract.date} />
      <Section title="مشخصات خریدار">
        <Facts columns={3} rows={[["نام و نام خانوادگی", doc.buyer.name], ["کد ملی", toPersianDigits(doc.buyer.national_id)], ["شماره موبایل", toPersianDigits(doc.buyer.mobile)]]} />
      </Section>
      {doc.guarantors.map((guarantor, index) => (
        <Section key={`${guarantor.name}${index}`} title={`مشخصات ضامن${doc.guarantors.length > 1 ? ` ${formatNumber(index + 1)}` : ""}`}>
          <Facts columns={3} rows={[["نام و نام خانوادگی", guarantor.name], ["کد ملی", toPersianDigits(guarantor.national_id)], ["شماره موبایل", toPersianDigits(guarantor.mobile)], ["نشانی", guarantor.address]]} />
        </Section>
      ))}
      <Section title="کالای فروخته‌شده"><Goods doc={doc} /></Section>
      <Section title="شرایط مالی"><Summary doc={doc} /></Section>
      <Section title="جدول اقساط"><Schedule doc={doc} /></Section>
      <Banks banks={doc.banks} />
      <Section title="شرایط و تعهدات">
        <ol className="list-decimal space-y-1 ps-5 text-xs leading-6">{doc.terms.map((term) => <li key={term}>{term}</li>)}</ol>
      </Section>
      <Signatures labels={doc.guarantors.length > 0 ? ["فروشنده", "خریدار", "ضامن"] : ["فروشنده", "خریدار"]} />
      <PaperFooter note={store.footer_note} website={store.website} />
    </>
  );
}
