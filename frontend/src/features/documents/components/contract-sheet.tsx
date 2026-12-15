import { formatDay, formatNumber, formatToman, toPersianDigits } from "@/lib/format";
import { Banks, Facts, Letterhead, PaperFooter, Section, Signatures, TitleBar } from "@/features/documents/components/paper-parts";
import { tomanInWords } from "@/features/documents/lib/number-words";
import type { ContractDoc, StoreInfo } from "@/features/documents/lib/schemas";

const cell = "border border-fg px-2 py-1";

function Schedule({ doc }: { doc: ContractDoc }) {
  return (
    <table className="w-full border-collapse border-2 border-fg text-sm">
      <thead>
        <tr className="bg-fg text-surface">
          {["قسط", "سررسید", "مبلغ (تومان)", "تاریخ پرداخت", "امضا / رسید"].map((title) => <th key={title} className={`${cell} text-center`}>{title}</th>)}
        </tr>
      </thead>
      <tbody>
        {doc.installments.map((item, index) => (
          <tr key={item.number} className={`break-inside-avoid ${index % 2 === 1 ? "bg-surface-sunken" : ""}`}>
            <td className={`${cell} text-center font-bold`}>{formatNumber(item.number)}</td>
            <td className={`${cell} text-center`}>{formatDay(item.due_date)}</td>
            <td className={`${cell} text-center font-bold`}>{formatNumber(item.amount)}</td>
            <td className={`${cell} h-9`} />
            <td className={`${cell} w-32`} />
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="font-black"><td className={cell} colSpan={2}>جمع اقساط</td><td className={`${cell} text-center`}>{formatNumber(doc.contract.total_payable)}</td><td className={cell} colSpan={2}>{tomanInWords(doc.contract.total_payable)}</td></tr>
      </tfoot>
    </table>
  );
}

function Goods({ doc }: { doc: ContractDoc }) {
  return (
    <table className="w-full border-collapse border-2 border-fg text-sm">
      <thead><tr className="bg-surface-sunken">{["ردیف", "شرح کالا", "تعداد", "قیمت نقدی واحد"].map((title) => <th key={title} className={`${cell} text-center`}>{title}</th>)}</tr></thead>
      <tbody>
        {doc.items.map((item, index) => (
          <tr key={`${item.title}${index}`}>
            <td className={`${cell} w-12 text-center`}>{formatNumber(index + 1)}</td>
            <td className={`${cell} font-bold`}>{item.title}{item.color && ` — ${item.color}`}</td>
            <td className={`${cell} w-16 text-center`}>{formatNumber(item.quantity)}</td>
            <td className={`${cell} w-40 text-center`}>{formatToman(item.unit_price)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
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
