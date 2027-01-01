"use client";

import { Bell, History, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ColorDot } from "@/components/ui/color-dot";
import { SquareImage } from "@/components/ui/square-image";
import { formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import { ProductFilters } from "@/features/admin/components/product-filters";
import type { Column } from "@/features/admin/components/ui/data-table";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import type { Row } from "@/features/admin/lib/api";
import { categoryTreeSource } from "@/features/admin/lib/fields";
import { useListFilters, useListParam } from "@/features/admin/lib/list-url";
import { num, rows, str } from "@/features/admin/lib/row";
import { AdjustStockModal } from "@/features/inventory/components/adjust-stock-modal";
import { AuditModal } from "@/features/inventory/components/audit-modal";
import { ReorderLevelModal } from "@/features/inventory/components/reorder-level-modal";
import { StockBadge } from "@/features/inventory/components/stock-badge";
import { StockOverview } from "@/features/inventory/components/stock-overview";
import { statusOptions } from "@/features/inventory/lib/labels";
import { stockTour } from "@/features/inventory/lib/tours";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";

type Dialog = { kind: "adjust" | "reorder"; product: Row } | { kind: "audit" } | null;

function VariantChips({ row }: { row: Row }) {
  const variants = rows(row, "variants");
  if (variants.length === 0) return null;
  return (
    <span className="mt-1 flex flex-wrap gap-1.5">
      {variants.map((variant) => (
        <span key={str(variant, "id")} className="inline-flex items-center gap-1 rounded-full bg-surface-sunken px-2 py-0.5 text-xs">
          <ColorDot hex={str(variant, "color_hex")} className="size-3" />
          {str(variant, "variant_label")}
          <b>{formatNumber(num(variant, "stock"))}</b>
        </span>
      ))}
    </span>
  );
}

/** Warehouse home: overview numbers, filterable stock list and the quick actions on each product. */
const ACTION = "inline-flex size-8 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border text-xs font-medium transition-colors hover:bg-surface-sunken 2xl:size-auto 2xl:px-2.5 2xl:py-1.5";
const LABEL = "sr-only 2xl:not-sr-only";

export function StockScreen() {
  const [status, setStatus] = useListParam("status");
  const [category, setCategory] = useListParam("category");
  const [search] = useListParam("search");
  const [filters, setFilters] = useListFilters();
  const [version, setVersion] = useState(0);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [listReady, setListReady] = useState(false);
  const tour = useTour({ ...stockTour, ready: listReady });

  const refresh = () => setVersion((v) => v + 1);
  const saved = () => {
    setDialog(null);
    refresh();
  };
  const columns: Column[] = [
    {
      key: "title", label: "کالا", primary: true,
      render: (row) => (
        <span className="flex items-start gap-3">
          <SquareImage src={mediaUrl(str(row, "image"))} className="size-12" />
          <span className="min-w-0"><span className="font-medium">{str(row, "title")}</span><span className="block text-xs text-fg-muted"><bdi dir="ltr">{str(row, "sku")}</bdi></span><VariantChips row={row} /></span>
        </span>
      ),
    },
    { key: "category_name", label: "دسته", hideOnMobile: true },
    { key: "stock", label: "موجودی", render: (row) => <span className="font-bold">{formatNumber(num(row, "stock"))}</span> },
    { key: "status", label: "وضعیت", render: (row) => <StockBadge status={str(row, "status")} /> },
    { key: "low_level", label: "حد سفارش", hideOnMobile: true, render: (row) => formatNumber(num(row, "low_level")) },
    {
      key: "actions", label: "عملیات",
      render: (row) => (
        <span className="flex flex-nowrap items-center gap-1.5" onClick={(event) => event.stopPropagation()}>
          <button type="button" data-tour="stock-adjust" onClick={() => setDialog({ kind: "adjust", product: row })} title="تعدیل" className={`${ACTION} border-transparent bg-primary-soft text-primary-ink`}><SlidersHorizontal className="size-4" /><span className={LABEL}>تعدیل</span></button>
          <button type="button" data-tour="stock-reorder" onClick={() => setDialog({ kind: "reorder", product: row })} title="حد سفارش" className={`${ACTION} border-border`}><Bell className="size-4" /><span className={LABEL}>حد سفارش</span></button>
          <Link href={`/admin/inventory/movements?product=${str(row, "id")}`} title="تاریخچه" className={`${ACTION} border-border`}><History className="size-4" /><span className={LABEL}>تاریخچه</span></Link>
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="موجودی کالاها"
        actions={
          <>
            <TourHelpButton tour={tour} />
            <Button data-tour="stock-audit" variant="soft" onClick={() => setDialog({ kind: "audit" })}>بررسی همخوانی</Button>
          </>
        }
      />
      <StockOverview version={version} />
      <ResourceList
        endpoint="inventory/stock/"
        columns={columns}
        searchable
        params={{ ...filters, status: status || undefined, category: category || undefined, v: String(version) }}
        onLoaded={() => setListReady(true)}
        filters={
          <div data-tour="stock-filters" className="flex flex-wrap items-center gap-3">
            <FilterSelect label="وضعیت" value={status} options={statusOptions} onChange={setStatus} />
            <FilterSelect label="دسته" value={category} source={categoryTreeSource} onChange={setCategory} />
            <ProductFilters endpoint="inventory/stock/" context={{ search, category, status }} values={filters} onChange={setFilters} />
          </div>
        }
      />
      {dialog?.kind === "adjust" && <AdjustStockModal product={dialog.product} onClose={() => setDialog(null)} onSaved={saved} />}
      {dialog?.kind === "reorder" && <ReorderLevelModal product={dialog.product} onClose={() => setDialog(null)} onSaved={saved} />}
      {dialog?.kind === "audit" && <AuditModal onClose={() => setDialog(null)} onFixed={saved} />}
      <Tour tour={tour} />
    </div>
  );
}
