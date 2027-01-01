"use client";

import { ChevronDown, Search, Undo2, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatNumber, formatToman } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { Select } from "@/components/ui/select";
import { SquareImage } from "@/components/ui/square-image";
import { useOptions } from "@/features/admin/lib/use-options";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { adminAction, adminList, type Row } from "@/features/admin/lib/api";
import { num, rows, str } from "@/features/admin/lib/row";
import { applyChanges, type FilterValues } from "@/features/catalog/lib/facet-params";
import { CounterFilters, counterOrders } from "@/features/inventory/components/counter-filters";
import { CounterUnitRow } from "@/features/inventory/components/counter-unit-row";
import { CounterVariants } from "@/features/inventory/components/counter-variants";
import { RecentSales } from "@/features/inventory/components/recent-sales";
import { StockBadge } from "@/features/inventory/components/stock-badge";
import { useStockSearch } from "@/features/inventory/hooks/use-stock-search";
import { counterTour } from "@/features/inventory/lib/tours";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";

/** Products shown at once; the API serves at most MAX_SIZE in one page. */
const PAGE_SIZE = 30;
const MAX_SIZE = 100;
const moneySource = { path: "treasury/money-accounts/", valueKey: "account", labelKey: "name" };

interface Sale {
  id: number;
  quantity: number;
  label: string;
}

/** The counter: find a product, tap "sold" on its variety or color. Always-open screen for in-store sales. */
export function CounterScreen() {
  const [query, setQuery] = useState("");
  const [version, setVersion] = useState(0);
  const [openId, setOpenId] = useState("");
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const [recent, setRecent] = useState<Row[]>([]);
  const [payTo, setPayTo] = useState("");
  const moneyAccounts = useOptions(moneySource);
  const [category, setCategory] = useState("");
  const [ordering, setOrdering] = useState("-sold_count");
  const [filters, setFilters] = useState<FilterValues>({});
  const [limit, setLimit] = useState(PAGE_SIZE);
  const { rows: products, count, loading } = useStockSearch(query, { ordering, pageSize: String(limit), filters: { ...filters, category }, version });
  const narrowed = query !== "" || category !== "" || Object.keys(filters).length > 0;
  const tour = useTour({ ...counterTour, ready: !loading });

  useEffect(() => {
    let active = true;
    void adminList("inventory/in-store-sales/?page_size=8").then((result) => {
      if (active && result.ok) setRecent(result.data.results);
    });
    return () => {
      active = false;
    };
  }, [version]);

  const sellProduct = (product: Row) => async (variant: Row | null, quantity: number, unitPrice: number | null, serial?: string): Promise<boolean> => {
    const result = await adminAction("POST", "inventory/in-store-sales/", {
      product: Number(str(product, "id")), variant: variant ? Number(str(variant, "id")) : null, quantity, ...(unitPrice === null ? {} : { unit_price: unitPrice }), ...(payTo ? { payment_account: Number(payTo) } : {}), ...(serial ? { serial } : {}),
    });
    if (!result.ok) return false;
    setLastSale({ id: num(result.data, "id"), quantity, label: variant ? `${str(product, "title")} — ${str(variant, "variant_label")}` : str(product, "title") });
    setVersion((v) => v + 1);
    return true;
  };

  const undo = async (id: number) => {
    const result = await adminAction("POST", `inventory/in-store-sales/${id}/undo/`);
    if (!result.ok) return;
    setLastSale((current) => (current?.id === id ? null : current));
    setVersion((v) => v + 1);
  };

  const expanded = products.length === 1 ? str(products[0] ?? {}, "id") : openId;

  return (
    <div className="pb-28">
      <PageHeader title="فروش حضوری" actions={<TourHelpButton tour={tour} />} />
      <div className={cn(recent.length > 0 && "xl:grid xl:grid-cols-[minmax(0,1fr)_23rem] xl:items-start xl:gap-6")}>
      <div className="min-w-0">
      {moneyAccounts.length > 0 && (
        <div className="mb-3 max-w-xs">
          <Select label="دریافت وجه در" value={payTo} onChange={setPayTo} options={moneyAccounts} clearable placeholder="صندوق پیش‌فرض" />
        </div>
      )}
      <div data-tour="counter-search" className="relative mb-4">
        <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-fg-muted" />
        <input
          autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="نام یا کد کالا را بنویسید..." aria-label="جستجوی کالا"
          className="h-12 w-full rounded-2xl border border-border bg-surface-raised ps-12 pe-12 text-base outline-none transition-smooth focus:border-primary sm:h-14 sm:text-lg"
        />
        {query && <button type="button" aria-label="پاک کردن جستجو" onClick={() => setQuery("")} className="absolute end-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full hover:bg-surface-sunken"><X className="size-5" /></button>}
      </div>
      <CounterFilters
        query={query} category={category} onCategory={setCategory} ordering={ordering} onOrdering={setOrdering}
        values={filters} onChange={(changes) => setFilters((current) => applyChanges(current, changes))}
      />
      <p className="mb-2 flex justify-between gap-3 text-sm text-fg-muted">
        <span>{narrowed ? "نتیجه‌ی جستجو" : `${counterOrders.find((item) => item.value === ordering)?.label ?? ""} کالاها`}</span>
        <span>{formatNumber(count)} کالا</span>
      </p>
      <ul data-tour="counter-results" className="grid gap-3">
        {products.map((product) => {
          const id = str(product, "id");
          const open = expanded === id;
          const variants = rows(product, "variants");
          const sell = sellProduct(product);
          const price = num(product, "final_price");
          return (
            <li key={id} className="min-w-0 rounded-2xl border border-border bg-surface-raised">
              <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? "" : id)} className="flex min-h-16 w-full min-w-0 items-center gap-3 p-3 text-start sm:p-4">
                <SquareImage src={mediaUrl(str(product, "image"))} className="size-16" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-base font-bold">{str(product, "title")}</span>
                  <span className="block text-xs text-fg-muted"><bdi dir="ltr">{str(product, "sku")}</bdi></span>
                  {!open && <span className="block text-sm font-bold">{formatToman(price)}</span>}
                </span>
                <span className="max-sm:hidden"><StockBadge status={str(product, "status")} /></span>
                <b className="shrink-0 text-xl">{formatNumber(num(product, "stock"))}</b>
                <ChevronDown className={cn("size-5 shrink-0 text-fg-muted transition-smooth", open && "rotate-180")} />
              </button>
              {open && (
                <ul className="grid gap-2 border-t border-border p-3">
                  {variants.length === 0 && <CounterUnitRow label={str(product, "title")} stock={num(product, "stock")} price={price} onSell={(quantity, unitPrice, serial) => sell(null, quantity, unitPrice, serial)} tracked={product.tracks_serials === true} />}
                  {variants.length > 0 && <CounterVariants product={product} query={query} onSell={sell} />}
                </ul>
              )}
            </li>
          );
        })}
        {products.length === 0 && !loading && <li className="rounded-2xl border border-dashed border-border p-8 text-center text-fg-muted">کالایی با این نام یا کد پیدا نشد.</li>}
      </ul>
      {count > products.length && limit < MAX_SIZE && <Button variant="soft" className="mt-3 h-11 w-full" disabled={loading} onClick={() => setLimit(Math.min(MAX_SIZE, limit + PAGE_SIZE))}>نمایش بیشتر</Button>}
      </div>
      <aside className="min-w-0 xl:sticky xl:top-20"><RecentSales sales={recent} onUndo={(sale) => void undo(num(sale, "id"))} /></aside>
      </div>
      {lastSale && (
        <div role="status" className="fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-border bg-surface-raised p-3 shadow-card">
          <p className="min-w-0 flex-1 text-sm"><b>{formatNumber(lastSale.quantity)} عدد</b> «{lastSale.label}» فروخته شد.</p>
          <Button variant="soft" className="h-11" onClick={() => void undo(lastSale.id)}><Undo2 className="size-4" />برگردان</Button>
          <button type="button" aria-label="بستن" onClick={() => setLastSale(null)} className="grid size-9 place-items-center rounded-full hover:bg-surface-sunken"><X className="size-4" /></button>
        </div>
      )}
      <Tour tour={tour} />
    </div>
  );
}
