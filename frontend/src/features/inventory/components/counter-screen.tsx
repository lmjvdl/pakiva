"use client";

import { ChevronDown, Search, Undo2, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ColorDot } from "@/components/ui/color-dot";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { num, rows, str } from "@/features/admin/lib/row";
import { CounterUnitRow } from "@/features/inventory/components/counter-unit-row";
import { StockBadge } from "@/features/inventory/components/stock-badge";
import { useStockSearch } from "@/features/inventory/hooks/use-stock-search";
import { counterTour } from "@/features/inventory/lib/tours";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";

const UNDO_NOTE = "برگشت فروش حضوری ثبت‌شده";

interface Sale {
  product: number;
  variant: number | null;
  quantity: number;
  label: string;
}

/** The counter: find a product, tap "sold" on its color. Always-open screen for in-store sales. */
export function CounterScreen() {
  const [query, setQuery] = useState("");
  const [version, setVersion] = useState(0);
  const [openId, setOpenId] = useState("");
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const { rows: products, loading } = useStockSearch(query, { ordering: "-sold_count", pageSize: "12", version });
  const tour = useTour({ ...counterTour, ready: !loading });

  const sellProduct = (product: Row) => async (variant: Row | null, quantity: number): Promise<boolean> => {
    const payload = { product: Number(str(product, "id")), variant: variant ? Number(str(variant, "id")) : null, kind: "in_store_sale", delta: -quantity };
    const result = await adminAction("POST", "inventory/stock/adjust/", payload);
    if (!result.ok) return false;
    setLastSale({ product: payload.product, variant: payload.variant, quantity, label: variant ? `${str(product, "title")} — ${str(variant, "color_name")}` : str(product, "title") });
    setVersion((v) => v + 1);
    return true;
  };

  const undo = async () => {
    if (!lastSale) return;
    const result = await adminAction("POST", "inventory/stock/adjust/", { product: lastSale.product, variant: lastSale.variant, kind: "adjustment", delta: lastSale.quantity, note: UNDO_NOTE });
    if (result.ok) {
      setLastSale(null);
      setVersion((v) => v + 1);
    }
  };

  const expanded = products.length === 1 ? str(products[0] ?? {}, "id") : openId;

  return (
    <div className="pb-28">
      <PageHeader title="فروش حضوری" description="کالایی که در فروشگاه فروختید را پیدا کنید و دکمه‌ی «فروختم» را بزنید؛ موجودی خودکار کم می‌شود." actions={<TourHelpButton tour={tour} />} />
      <div data-tour="counter-search" className="relative mb-4">
        <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-fg-muted" />
        <input
          autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="نام یا کد کالا را بنویسید..." aria-label="جستجوی کالا"
          className="h-14 w-full rounded-2xl border border-border bg-surface-raised ps-12 pe-12 text-lg outline-none transition-smooth focus:border-primary"
        />
        {query && <button type="button" aria-label="پاک کردن جستجو" onClick={() => setQuery("")} className="absolute end-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full hover:bg-surface-sunken"><X className="size-5" /></button>}
      </div>
      <p className="mb-2 text-sm text-fg-muted">{query ? "نتیجه‌ی جستجو" : "پرفروش‌ترین کالاها"}</p>
      <ul data-tour="counter-results" className="grid gap-3">
        {products.map((product) => {
          const id = str(product, "id");
          const open = expanded === id;
          const variants = rows(product, "variants");
          const sell = sellProduct(product);
          return (
            <li key={id} className="rounded-2xl border border-border bg-surface-raised">
              <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? "" : id)} className="flex min-h-16 w-full items-center gap-3 p-4 text-start">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-bold">{str(product, "title")}</span>
                  <span className="block text-xs text-fg-muted" dir="ltr">{str(product, "sku")}</span>
                </span>
                <StockBadge status={str(product, "status")} />
                <b className="text-xl">{formatNumber(num(product, "stock"))}</b>
                <ChevronDown className={cn("size-5 text-fg-muted transition-smooth", open && "rotate-180")} />
              </button>
              {open && (
                <ul className="grid gap-2 border-t border-border p-3">
                  {variants.length === 0 && <CounterUnitRow label={str(product, "title")} stock={num(product, "stock")} onSell={(quantity) => sell(null, quantity)} />}
                  {variants.map((variant) => (
                    <CounterUnitRow
                      key={str(variant, "id")} stock={num(variant, "stock")} onSell={(quantity) => sell(variant, quantity)}
                      label={<><ColorDot hex={str(variant, "color_hex")} className="size-6" />{str(variant, "color_name")}</>}
                    />
                  ))}
                </ul>
              )}
            </li>
          );
        })}
        {products.length === 0 && !loading && <li className="rounded-2xl border border-dashed border-border p-8 text-center text-fg-muted">کالایی با این نام یا کد پیدا نشد.</li>}
      </ul>
      {lastSale && (
        <div role="status" className="fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-border bg-surface-raised p-3 shadow-card">
          <p className="min-w-0 flex-1 text-sm"><b>{formatNumber(lastSale.quantity)} عدد</b> «{lastSale.label}» فروخته شد.</p>
          <Button variant="soft" className="h-11" onClick={() => void undo()}><Undo2 className="size-4" />برگردان</Button>
          <button type="button" aria-label="بستن" onClick={() => setLastSale(null)} className="grid size-9 place-items-center rounded-full hover:bg-surface-sunken"><X className="size-4" /></button>
        </div>
      )}
      <Tour tour={tour} />
    </div>
  );
}
