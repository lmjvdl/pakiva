"use client";

import { useState } from "react";

import { cn } from "@/lib/cn";
import { formatDateTime, formatNumber, formatToman } from "@/lib/format";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import type { Column } from "@/features/admin/components/ui/data-table";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { ListLink } from "@/features/admin/components/ui/list-link";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { useListParam } from "@/features/admin/lib/list-url";
import { num, str } from "@/features/admin/lib/row";
import { movementKindOptions } from "@/features/inventory/lib/labels";
import { movementsTour } from "@/features/inventory/lib/tours";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";

const columns: Column[] = [
  { key: "created_at", label: "زمان", render: (row) => formatDateTime(str(row, "created_at")) },
  {
    key: "product_title", label: "کالا", primary: true,
    render: (row) => <span className="block"><span className="font-medium">{str(row, "product_title")}</span>{str(row, "variant_label") && <span className="text-fg-muted"> — {str(row, "variant_label")}</span>}<span className="block text-xs text-fg-muted" dir="ltr">{str(row, "sku")}</span></span>,
  },
  { key: "kind_label", label: "نوع", render: (row) => <ToneBadge tone={num(row, "delta") > 0 ? "success" : "warning"}>{str(row, "kind_label")}</ToneBadge> },
  {
    key: "delta", label: "تغییر",
    render: (row) => <b dir="ltr" className={cn("inline-block", num(row, "delta") > 0 ? "text-success" : "text-danger")}>{num(row, "delta") > 0 ? "+" : "−"}{formatNumber(Math.abs(num(row, "delta")))}</b>,
  },
  { key: "balance_after", label: "موجودی پس از", render: (row) => formatNumber(num(row, "balance_after")) },
  { key: "reference", label: "مرجع", className: "font-mono text-xs", render: (row) => str(row, "reference") || "—" },
  { key: "unit_cost", label: "قیمت خرید واحد", hideOnMobile: true, render: (row) => (str(row, "unit_cost") ? formatToman(num(row, "unit_cost")) : "—") },
  { key: "note", label: "توضیح", hideOnMobile: true, render: (row) => str(row, "note") || "—" },
  { key: "actor_name", label: "ثبت‌کننده", hideOnMobile: true },
];

/** Immutable history of every stock change, optionally narrowed to one product. */
export function MovementsScreen() {
  const [kind, setKind] = useListParam("kind");
  const [product, setProduct] = useListParam("product");
  const [ready, setReady] = useState(false);
  const tour = useTour({ ...movementsTour, ready });
  return (
    <div>
      <PageHeader title="تاریخچه‌ی حرکات انبار" description="همه‌ی ورودها، خروج‌ها، فروش‌ها و تعدیل‌ها به‌ترتیب زمان. این فهرست فقط خواندنی است." actions={<TourHelpButton tour={tour} />} />
      {product && (
        <p className="mb-3 flex items-center gap-2 text-sm">
          <ToneBadge tone="primary">فقط یک کالا نمایش داده می‌شود</ToneBadge>
          <button type="button" onClick={() => setProduct("")} className="text-primary-ink underline">نمایش همه</button>
          <ListLink href="/admin/inventory/stock" className="text-fg-muted underline">بازگشت به موجودی</ListLink>
        </p>
      )}
      <div data-tour="movements-table">
        <ResourceList
          endpoint="inventory/movements/"
          columns={columns}
          searchable
          params={{ kind: kind || undefined, product: product || undefined }}
          onLoaded={() => setReady(true)}
          filters={<span data-tour="movements-filters" className="flex items-center"><FilterSelect label="نوع حرکت" value={kind} options={movementKindOptions} onChange={setKind} /></span>}
        />
      </div>
      <Tour tour={tour} />
    </div>
  );
}
