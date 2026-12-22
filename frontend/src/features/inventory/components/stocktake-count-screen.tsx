"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { NumericInput } from "@/components/ui/numeric-input";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { ConfirmButton } from "@/features/admin/components/ui/confirm-button";
import { ListLink } from "@/features/admin/components/ui/list-link";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { StatCard } from "@/features/admin/components/ui/stat-card";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { adminAction, adminGet, type Row } from "@/features/admin/lib/api";
import { num, rows, str } from "@/features/admin/lib/row";
import { StocktakeEditModal } from "@/features/inventory/components/stocktake-edit-modal";
import { stocktakeStatusTone } from "@/features/inventory/lib/labels";
import { stocktakeCountTour } from "@/features/inventory/lib/tours";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";

type Filter = "all" | "uncounted" | "different";

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "همه" }, { value: "uncounted", label: "شمارش‌نشده" }, { value: "different", label: "دارای اختلاف" },
];

const lineName = (line: Row) => (str(line, "color_name") ? `${str(line, "product_title")} — ${str(line, "color_name")}` : str(line, "product_title"));

/** Count sheet of one stocktake: type the real quantity per line, save, then apply the differences. */
export function StocktakeCountScreen({ id }: { id: string }) {
  const [stocktake, setStocktake] = useState<Row | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const tour = useTour({ ...stocktakeCountTour, ready: stocktake !== null && str(stocktake, "status") === "open" });

  const load = useCallback(() => {
    void adminGet(`inventory/stocktakes/${id}/`).then((result) => {
      if (result.ok) {
        setStocktake(result.data);
        setDraft({});
      }
    });
  }, [id]);
  useEffect(load, [load]);

  const lines = useMemo(() => rows(stocktake ?? {}, "lines"), [stocktake]);
  const open = stocktake !== null && str(stocktake, "status") === "open";
  const countOf = (line: Row): string => draft[str(line, "id")] ?? (line.counted === null ? "" : str(line, "counted"));
  const differenceOf = (line: Row): number | null => (countOf(line) === "" ? null : Number(countOf(line)) - num(line, "expected"));

  const visible = lines.filter((line) => {
    const matches = !query || lineName(line).includes(query) || str(line, "sku").toLowerCase().includes(query.toLowerCase());
    const difference = differenceOf(line);
    if (filter === "uncounted") return matches && countOf(line) === "";
    if (filter === "different") return matches && difference !== null && difference !== 0;
    return matches;
  });
  const changed = Object.keys(draft);

  const save = async (): Promise<boolean> => {
    if (changed.length === 0) return true;
    const result = await adminAction("POST", `inventory/stocktakes/${id}/counts/`, {
      counts: changed.map((lineId) => ({ line: Number(lineId), counted: draft[lineId] === "" ? null : Number(draft[lineId]) })),
    });
    if (result.ok) {
      setStocktake(result.data);
      setDraft({});
    }
    return result.ok;
  };
  const apply = async () => {
    if (!(await save())) return;
    const result = await adminAction("POST", `inventory/stocktakes/${id}/apply/`);
    if (result.ok) setStocktake(result.data);
  };
  const cancel = async () => {
    const result = await adminAction("POST", `inventory/stocktakes/${id}/cancel/`);
    if (result.ok) setStocktake(result.data);
  };

  if (!stocktake) return <p className="py-10 text-center text-sm text-fg-muted">در حال بارگذاری...</p>;
  const counted = lines.filter((line) => countOf(line) !== "").length;
  const different = lines.filter((line) => (differenceOf(line) ?? 0) !== 0).length;

  return (
    <div>
      <PageHeader
        title={`انبارگردانی ${str(stocktake, "number")}${str(stocktake, "title") ? ` — ${str(stocktake, "title")}` : ""}`}
        description={str(stocktake, "note") || "تعداد واقعی هر کالا را وارد کنید. ردیف‌های خالی دست‌نخورده می‌مانند."}
        actions={
          <>
            {open && <TourHelpButton tour={tour} />}
            <Button variant="ghost" className="h-10" onClick={() => setEditing(true)}>ویرایش عنوان و توضیح</Button>
            <ToneBadge tone={stocktakeStatusTone[str(stocktake, "status")] ?? "neutral"}>{str(stocktake, "status_label")}</ToneBadge>
          </>
        }
      />
      <div className="mb-4 grid grid-cols-3 gap-3">
        <StatCard label="کل ردیف‌ها" value={formatNumber(lines.length)} />
        <StatCard label="شمارش‌شده" value={formatNumber(counted)} />
        <StatCard label="دارای اختلاف" value={formatNumber(different)} />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جستجوی کالا..." aria-label="جستجوی کالا" className="h-10 min-w-52 rounded-xl border border-border bg-surface-raised px-3 text-sm outline-none transition-smooth focus:border-primary" />
        <div role="group" aria-label="فیلتر ردیف‌ها" className="flex gap-1">
          {filters.map((item) => (
            <button key={item.value} type="button" aria-pressed={filter === item.value} onClick={() => setFilter(item.value)}
              className={cn("transition-smooth rounded-full px-3 py-1.5 text-xs", filter === item.value ? "bg-primary text-primary-fg" : "bg-surface-sunken hover:bg-primary-soft")}>{item.label}</button>
          ))}
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-2">
        {visible.map((line, index) => {
          const difference = differenceOf(line);
          return (
            <li key={str(line, "id")} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-raised p-3">
              <span className="min-w-48 flex-1">
                <span className="block text-sm font-medium">{lineName(line)}</span>
                <span className="block text-xs text-fg-muted" dir="ltr">{str(line, "sku")}</span>
              </span>
              <span className="text-xs text-fg-muted">موجودی سیستم: <b className="text-fg">{formatNumber(num(line, "expected"))}</b></span>
              {open ? (
                <NumericInput
                  data-tour={index === 0 ? "count-input" : undefined} aria-label={`تعداد شمارش‌شده ${lineName(line)}`} value={countOf(line)} placeholder="تعداد"
                  onValueChange={(next) => setDraft((current) => ({ ...current, [str(line, "id")]: next }))}
                  className="h-10 w-28 rounded-xl border border-border bg-surface px-3 text-center text-sm outline-none transition-smooth focus:border-primary"
                />
              ) : (
                <b>{countOf(line) === "" ? "—" : formatNumber(Number(countOf(line)))}</b>
              )}
              <span className="w-16 text-end">
                {difference !== null && difference !== 0 && <b dir="ltr" className={cn(difference > 0 ? "text-success" : "text-danger")}>{difference > 0 ? "+" : "−"}{formatNumber(Math.abs(difference))}</b>}
              </span>
            </li>
          );
        })}
        {visible.length === 0 && <li className="py-8 text-center text-sm text-fg-muted">ردیفی برای نمایش نیست.</li>}
      </ul>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <ListLink href="/admin/inventory/stocktakes" className="text-sm text-fg-muted underline">بازگشت به فهرست</ListLink>
        {open && (
          <div className="flex flex-wrap gap-2">
            <ConfirmButton label="لغو انبارگردانی" title="لغو انبارگردانی" message="این شمارش بدون هیچ تغییری در موجودی بسته می‌شود." onConfirm={cancel} />
            <Button data-tour="count-save" variant="soft" disabled={changed.length === 0} onClick={() => void save()}>ذخیره‌ی شمارش‌ها</Button>
            <span data-tour="count-apply">
              <ConfirmButton
                label="اعمال اختلاف‌ها" title="اعمال اختلاف‌ها" message="اختلاف ردیف‌های شمارش‌شده در موجودی ثبت می‌شود و این انبارگردانی بسته خواهد شد."
                onConfirm={apply} className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-strong"
              />
            </span>
          </div>
        )}
      </div>
      {editing && <StocktakeEditModal stocktake={stocktake} onClose={() => setEditing(false)} onSaved={(updated) => { setStocktake((current) => (current ? { ...current, title: updated.title, note: updated.note } : current)); setEditing(false); }} />}
      <Tour tour={tour} />
    </div>
  );
}
