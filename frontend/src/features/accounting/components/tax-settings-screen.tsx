"use client";

import { useEffect, useState } from "react";

import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { adminGet, type Row } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";

const fields: FieldDef[] = [
  { name: "vat_enabled", label: "محاسبه مالیات بر ارزش افزوده فعال باشد", kind: "checkbox", span: 2 },
  { name: "vat_percent", label: "نرخ مالیات (درصد)", kind: "number", required: true, ltr: true, hint: "قیمت‌های فروشگاه شامل مالیات فرض می‌شوند و سهم مالیات در دفتر جدا ثبت می‌شود." },
];

/** VAT switch and rate. Off by default: nothing about customer prices changes. */
export function TaxSettingsScreen() {
  const [row, setRow] = useState<Row | null>(null);
  useEffect(() => {
    let active = true;
    void adminGet("accounting/tax-settings/").then((result) => active && result.ok && setRow(result.data));
    return () => {
      active = false;
    };
  }, []);
  return (
    <div>
      <PageHeader title="مالیات بر ارزش افزوده" description="با روشن شدن این گزینه، از فروش‌های بعدی سهم مالیات در دفتر حسابداری جدا ثبت می‌شود." />
      {row && <ResourceForm fields={fields} endpoint="accounting/tax-settings/" row={row} submit={{ method: "PUT", path: "accounting/tax-settings/" }} onSaved={setRow} />}
    </div>
  );
}
