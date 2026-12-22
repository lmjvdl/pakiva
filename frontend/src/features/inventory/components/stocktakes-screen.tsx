"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDateTime, formatNumber } from "@/lib/format";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import type { Column } from "@/features/admin/components/ui/data-table";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { Modal } from "@/features/admin/components/ui/modal";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { useListParam } from "@/features/admin/lib/list-url";
import { num, str } from "@/features/admin/lib/row";
import { StocktakeNewForm } from "@/features/inventory/components/stocktake-new-form";
import { stocktakeStatusOptions, stocktakeStatusTone } from "@/features/inventory/lib/labels";
import { stocktakesTour } from "@/features/inventory/lib/tours";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";

const columns: Column[] = [
  { key: "number", label: "شماره", primary: true, className: "font-mono text-xs" },
  { key: "title", label: "عنوان", render: (row) => str(row, "title") || "—" },
  { key: "status", label: "وضعیت", render: (row) => <ToneBadge tone={stocktakeStatusTone[str(row, "status")] ?? "neutral"}>{str(row, "status_label")}</ToneBadge> },
  { key: "lines_counted", label: "پیشرفت شمارش", render: (row) => `${formatNumber(num(row, "lines_counted"))} از ${formatNumber(num(row, "lines_total"))}` },
  { key: "lines_different", label: "ردیف دارای اختلاف", render: (row) => formatNumber(num(row, "lines_different")) },
  { key: "created_at", label: "شروع", hideOnMobile: true, render: (row) => formatDateTime(str(row, "created_at")) },
];

/** Counting sessions: start one, open it to count, then apply the differences. */
export function StocktakesScreen() {
  const router = useRouter();
  const [status, setStatus] = useListParam("status");
  const [creating, setCreating] = useState(false);
  const [ready, setReady] = useState(false);
  const tour = useTour({ ...stocktakesTour, ready });
  return (
    <div>
      <PageHeader
        title="انبارگردانی"
        description="تعداد واقعی کالاها را بشمارید و فقط اختلاف با موجودی سیستم را در انبار ثبت کنید."
        actions={
          <>
            <TourHelpButton tour={tour} />
            <Button data-tour="stocktake-new" onClick={() => setCreating(true)}><Plus className="size-4" />انبارگردانی جدید</Button>
          </>
        }
      />
      <div data-tour="stocktakes-table">
        <ResourceList
          endpoint="inventory/stocktakes/" columns={columns} searchable params={{ status: status || undefined }}
          onRowClick={(row) => router.push(`/admin/inventory/stocktakes/${str(row, "id")}`)} onLoaded={() => setReady(true)}
          filters={<FilterSelect label="وضعیت" value={status} options={stocktakeStatusOptions} onChange={setStatus} />}
        />
      </div>
      <Modal open={creating} onClose={() => setCreating(false)} title="انبارگردانی جدید">
        <StocktakeNewForm onCreated={(row) => router.push(`/admin/inventory/stocktakes/${str(row, "id")}`)} />
      </Modal>
      <Tour tour={tour} />
    </div>
  );
}
