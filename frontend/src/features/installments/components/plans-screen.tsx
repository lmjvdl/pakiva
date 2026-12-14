"use client";

import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import type { Column } from "@/features/admin/components/ui/data-table";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { bool, str } from "@/features/admin/lib/row";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";
import { plansTour } from "@/features/accounting/lib/tours";
import { planFields } from "@/features/installments/lib/installment-config";

const columns: Column[] = [
  { key: "name", label: "طرح", primary: true },
  { key: "monthly_percent", label: "سود ماهانه", render: (row) => `${str(row, "monthly_percent")}٪` },
  { key: "months", label: "اقساط", render: (row) => `${str(row, "min_months")} تا ${str(row, "max_months")} ماه` },
  { key: "min_down_percent", label: "حداقل پیش‌پرداخت", render: (row) => `${str(row, "min_down_percent")}٪` },
  { key: "is_active", label: "وضعیت", render: (row) => <ToneBadge tone={bool(row, "is_active") ? "success" : "neutral"}>{bool(row, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge> },
];

/** Installment plans: profit method, limits and late-fee terms. */
export function PlansScreen() {
  const tour = useTour(plansTour);
  return (
    <>
      <ResourceCrud
        title="طرح‌های اقساطی" description="شرایط سود، پیش‌پرداخت و جریمه دیرکرد؛ هر قرارداد نسخه‌ای از شرایط طرح را نگه می‌دارد."
        endpoint="installments/plans/" columns={columns} fields={planFields} searchable actionsBefore={<TourHelpButton tour={tour} />} addTourId="plan-new"
      />
      <Tour tour={tour} />
    </>
  );
}
