import type { ReactNode } from "react";

import { formatDay, toPersianDigits } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { usePaper } from "@/features/documents/components/paper-context";
import { columnsFor } from "@/features/documents/lib/paper";
import type { BankInfo, StoreInfo } from "@/features/documents/lib/schemas";

/** Used until a logo is uploaded in the store profile. */
const BRAND_LOGO = "/brand/logo.png";

const hasText = (value: string): boolean => value.trim() !== "";

/** Letterhead: logo, brand and the identifiers an official document carries. */
export function Letterhead({ store }: { store: StoreInfo }) {
  const { stacked } = usePaper();
  const identifiers: [string, string][] = [
    ["شناسه ملی", store.national_id], ["کد اقتصادی", store.economic_code], ["شماره ثبت", store.registration_number], ["کد پستی", store.postal_code],
  ];
  return (
    <header className={`flex gap-4 border-b-4 border-double border-fg pb-3 ${stacked ? "flex-col items-center text-center" : "items-center"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- print needs a plain <img>, loaded at once */}
      <img src={mediaUrl(store.logo) ?? BRAND_LOGO} alt={store.name} className={`shrink-0 object-contain grayscale contrast-125 ${stacked ? "size-14" : "size-20"}`} />
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-black leading-tight [overflow-wrap:anywhere]">{store.legal_name || store.name || "فروشگاه"}</h1>
        {hasText(store.legal_name) && hasText(store.name) && <p className="text-sm font-semibold">{store.name}</p>}
        <p className={`mt-1 flex flex-wrap gap-x-4 text-xs ${stacked ? "justify-center" : ""}`}>
          {identifiers.filter(([, value]) => hasText(value)).map(([label, value]) => <span key={label}>{label}: <b>{toPersianDigits(value)}</b></span>)}
        </p>
      </div>
      <div className={`text-xs leading-6 ${stacked ? "text-center" : "shrink-0 text-end"}`}>
        {hasText(store.phone) && <p>تلفن: <b dir="ltr">{toPersianDigits(store.phone)}</b></p>}
        {hasText(store.website) && <p dir="ltr">{store.website}</p>}
      </div>
    </header>
  );
}

/** Document title bar: bold inverted label next to the number and date box. */
export function TitleBar({ title, number, date }: { title: string; number: string; date: string }) {
  const { stacked } = usePaper();
  return (
    <div className={`mt-4 flex gap-3 ${stacked ? "flex-col" : "items-stretch"}`}>
      <h2 className="flex-1 bg-fg px-4 py-2 text-center text-xl font-black text-surface [overflow-wrap:anywhere]">{title}</h2>
      <dl className={`grid grid-cols-[auto_1fr] gap-x-3 border-2 border-fg px-3 py-1 text-sm ${stacked ? "" : "min-w-44"}`}>
        <dt>شماره:</dt><dd className="font-bold" dir="ltr">{toPersianDigits(number)}</dd>
        <dt>تاریخ:</dt><dd className="font-bold">{formatDay(date)}</dd>
      </dl>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-4 break-inside-avoid">
      <h3 className="mb-1 border-s-8 border-fg ps-2 text-sm font-black">{title}</h3>
      {children}
    </section>
  );
}

/** Label/value cells in a bordered grid. */
export function Facts({ rows, columns = 3 }: { rows: [string, string][]; columns?: 2 | 3 | 4 }) {
  const paper = usePaper();
  return (
    <dl className="grid border border-fg text-sm" style={{ gridTemplateColumns: `repeat(${columnsFor(columns, paper)}, minmax(0, 1fr))` }}>
      {rows.filter(([, value]) => hasText(value)).map(([label, value]) => (
        <div key={label} className="min-w-0 border border-border px-2 py-1 [overflow-wrap:anywhere]"><dt className="text-xs text-fg-muted">{label}</dt><dd className="font-bold">{value}</dd></div>
      ))}
    </dl>
  );
}

export function Banks({ banks }: { banks: BankInfo[] }) {
  const paper = usePaper();
  if (banks.length === 0) return null;
  return (
    <Section title="حساب‌های پرداخت">
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columnsFor(2, paper)}, minmax(0, 1fr))` }}>
        {banks.map((bank) => (
          <div key={`${bank.iban}${bank.account_number}${bank.card_number}`} className="min-w-0 border-2 border-fg px-3 py-2 text-sm leading-6 [overflow-wrap:anywhere]">
            <p className="font-black">{bank.bank_name}{hasText(bank.holder_name) && ` — ${bank.holder_name}`}</p>
            {hasText(bank.account_number) && <p>شماره حساب: <b dir="ltr">{toPersianDigits(bank.account_number)}</b></p>}
            {hasText(bank.card_number) && <p>شماره کارت: <b dir="ltr">{toPersianDigits(bank.card_number)}</b></p>}
            {hasText(bank.iban) && <p>شبا: <b dir="ltr" className="break-all">{bank.iban}</b></p>}
          </div>
        ))}
      </div>
    </Section>
  );
}

/** Signature boxes with room to sign and stamp. */
export function Signatures({ labels }: { labels: string[] }) {
  return (
    <div className="mt-6 grid break-inside-avoid gap-3" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
      {labels.map((label) => <div key={label} className="h-24 border-2 border-fg px-2 pt-1 text-center text-sm font-bold">{label}<span className="block text-xs font-normal text-fg-muted">امضا و مهر</span></div>)}
    </div>
  );
}

export function PaperFooter({ note, website }: { note: string; website: string }) {
  if (!hasText(note) && !hasText(website)) return null;
  return <footer className="mt-4 border-t-2 border-fg pt-1 text-center text-xs">{note}</footer>;
}
