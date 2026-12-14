import { formatNumber } from "@/lib/format";

export interface SectionData {
  title: string;
  rows: { code: string; name: string; balance: number }[];
}

export function SectionTable({ section }: { section: SectionData }) {
  return (
    <section className="rounded-2xl border border-border p-4">
      <h3 className="mb-2 font-semibold">{section.title}</h3>
      {section.rows.length === 0 ? <p className="text-sm text-fg-muted">گردشی ثبت نشده است.</p> : (
        <ul className="grid gap-1 text-sm">
          {section.rows.map((row) => <li key={row.code} className="flex justify-between gap-2"><span>{row.name}</span><span>{formatNumber(row.balance)}</span></li>)}
        </ul>
      )}
    </section>
  );
}

export function TotalLine({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return <p className={`flex justify-between rounded-xl bg-surface-sunken px-4 py-2 text-sm ${strong ? "font-bold" : ""}`}><span>{label}</span><span>{formatNumber(value)} تومان</span></p>;
}
