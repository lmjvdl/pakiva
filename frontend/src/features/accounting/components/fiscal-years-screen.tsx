"use client";

import { Lock, Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDay } from "@/lib/format";
import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import type { Column } from "@/features/admin/components/ui/data-table";
import { Modal } from "@/features/admin/components/ui/modal";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import type { Row } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";
import { bool, num, str } from "@/features/admin/lib/row";

const createFields: FieldDef[] = [{ name: "year", label: "سال مالی (شمسی)", kind: "number", required: true, ltr: true, stepper: false, hint: "مثلاً ۱۴۰۵" }];
const lockFields: FieldDef[] = [{ name: "locked_until", label: "قفل تا تاریخ", kind: "date", hint: "هیچ سندی در این تاریخ و قبل از آن ثبت نمی‌شود. خالی یعنی بدون قفل." }];

const day = (row: Row, key: string) => (str(row, key) ? formatDay(str(row, key)) : "—");

/** Fiscal years: create a year, set the date before which the books are locked. */
export function FiscalYearsScreen() {
  const [creating, setCreating] = useState(false);
  const [locking, setLocking] = useState<Row | null>(null);
  const [closing, setClosing] = useState<Row | null>(null);
  const [version, setVersion] = useState(0);
  const done = () => {
    setCreating(false);
    setLocking(null);
    setClosing(null);
    setVersion((v) => v + 1);
  };
  const columns: Column[] = [
    { key: "year", label: "سال", primary: true, render: (row) => <b>{num(row, "year")}</b> },
    { key: "start_date", label: "شروع", render: (row) => day(row, "start_date") },
    { key: "end_date", label: "پایان", render: (row) => day(row, "end_date") },
    { key: "locked_until", label: "قفل تا", render: (row) => day(row, "locked_until") },
    { key: "last_number", label: "تعداد اسناد", render: (row) => num(row, "last_number") },
    { key: "is_closed", label: "وضعیت", render: (row) => <ToneBadge tone={bool(row, "is_closed") ? "neutral" : "success"}>{bool(row, "is_closed") ? "بسته" : "باز"}</ToneBadge> },
    {
      key: "actions", label: "",
      render: (row) => (
        <span className="flex gap-1">
          <Button variant="ghost" className="h-9 px-3" onClick={() => setLocking(row)}><Lock className="size-4" />قفل</Button>
          {!bool(row, "is_closed") && <Button variant="ghost" className="h-9 px-3" onClick={() => setClosing(row)}>بستن سال</Button>}
        </span>
      ),
    },
  ];
  return (
    <div>
      <PageHeader title="سال مالی" description="هر سند در سال مالی تاریخ خودش شماره‌گذاری می‌شود." actions={<Button onClick={() => setCreating(true)}><Plus className="size-4" />سال مالی جدید</Button>} />
      <ResourceList key={version} endpoint="accounting/fiscal-years/" columns={columns} />
      <Modal open={creating} onClose={() => setCreating(false)} title="سال مالی جدید">
        <ResourceForm fields={createFields} endpoint="accounting/fiscal-years/" row={null} onSaved={done} submitLabel="ایجاد" />
      </Modal>
      <Modal open={locking !== null} onClose={() => setLocking(null)} title="قفل تاریخ حسابداری">
        {locking && (
          <ResourceForm fields={lockFields} endpoint="accounting/fiscal-years/" row={null} defaults={{ locked_until: locking.locked_until }}
            submit={{ method: "POST", path: `accounting/fiscal-years/${str(locking, "id")}/lock/` }} onSaved={done} />
        )}
      </Modal>
      <Modal open={closing !== null} onClose={() => setClosing(null)} title="بستن سال مالی">
        {closing && (
          <div className="grid gap-4">
            <p className="text-sm">با بستن سال، سود یا زیان سال به «سود انباشته» منتقل می‌شود، مانده‌ی حساب‌ها (از جمله بدهی مشتریان) با «سند افتتاحیه» به سال بعد می‌رود و دیگر در این سال سندی ثبت نمی‌شود. سال بعد باید قبلاً تعریف شده باشد. این کار قابل برگشت نیست.</p>
            <ResourceForm fields={[]} endpoint="accounting/fiscal-years/" row={null} submit={{ method: "POST", path: `accounting/fiscal-years/${str(closing, "id")}/close/` }} onSaved={done} submitLabel="بستن سال" />
          </div>
        )}
      </Modal>
    </div>
  );
}
