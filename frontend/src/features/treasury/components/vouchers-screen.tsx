"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDay, formatNumber, formatToman } from "@/lib/format";
import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import type { Column } from "@/features/admin/components/ui/data-table";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { Modal } from "@/features/admin/components/ui/modal";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import type { Row } from "@/features/admin/lib/api";
import { useListParam } from "@/features/admin/lib/list-url";
import { bool, num, str } from "@/features/admin/lib/row";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";
import { vouchersTour } from "@/features/accounting/lib/tours";
import { voucherKindOptions } from "@/features/treasury/lib/labels";
import { gatewaySettleFields, posSettleFields, reverseFields, voucherFields, voucherTitle, type NewVoucherKind } from "@/features/treasury/lib/voucher-fields";

type Dialog = { type: "new"; kind: NewVoucherKind } | { type: "pos" } | { type: "gateway" } | { type: "reverse"; voucher: Row } | null;

const columns = (onReverse: (row: Row) => void): Column[] => [
  { key: "entry_number", label: "سند", render: (row) => formatNumber(num(row, "entry_number")) },
  { key: "date", label: "تاریخ", render: (row) => formatDay(str(row, "date")) },
  { key: "kind_label", label: "نوع", primary: true },
  { key: "amount", label: "مبلغ", render: (row) => formatToman(num(row, "amount")) },
  { key: "account_name", label: "حساب" },
  { key: "party_name", label: "طرف‌حساب", render: (row) => str(row, "party_name") || str(row, "counter_account_name") },
  {
    key: "state", label: "وضعیت",
    render: (row) =>
      bool(row, "is_reversed")
        ? <ToneBadge tone="warning">برگشت‌خورده</ToneBadge>
        : <button type="button" onClick={() => onReverse(row)} className="rounded-lg px-2 py-1 text-xs text-danger hover:bg-danger/10">برگشت</button>,
  },
];

/** Receipts, payments, transfers and POS settlements; a wrong voucher is reversed, not edited. */
export function VouchersScreen() {
  const tour = useTour(vouchersTour);
  const [kind, setKind] = useListParam("kind");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [version, setVersion] = useState(0);
  const close = () => setDialog(null);
  const done = () => {
    close();
    setVersion((v) => v + 1);
  };
  const newKinds: NewVoucherKind[] = ["receipt", "payment", "transfer"];
  return (
    <div>
      <PageHeader
        title="دریافت و پرداخت"
        description="همه‌ی حرکت‌های پول: دریافت، پرداخت، انتقال بین حساب‌ها و تسویه کارتخوان. هر سند خودکار سند حسابداری می‌سازد."
        actions={
          <>
            <TourHelpButton tour={tour} />
            {newKinds.map((item) => <Button data-tour={item === "receipt" ? "voucher-new" : undefined} key={item} variant={item === "receipt" ? "primary" : "soft"} onClick={() => setDialog({ type: "new", kind: item })}>{voucherTitle[item]}</Button>)}
            <Button variant="soft" onClick={() => setDialog({ type: "pos" })}>تسویه کارتخوان</Button>
            <Button variant="soft" onClick={() => setDialog({ type: "gateway" })}>تسویه درگاه اینترنتی</Button>
          </>
        }
      />
      <div data-tour="vouchers-table">
      <ResourceList
        key={version} endpoint="treasury/vouchers/" searchable params={{ kind: kind || undefined }}
        columns={columns((voucher) => setDialog({ type: "reverse", voucher }))}
        filters={<FilterSelect label="نوع" value={kind} options={voucherKindOptions} onChange={setKind} />}
      />
      </div>
      <Tour tour={tour} />
      <Modal open={dialog?.type === "new"} onClose={close} title={dialog?.type === "new" ? voucherTitle[dialog.kind] : ""} wide>
        {dialog?.type === "new" && <ResourceForm fields={voucherFields(dialog.kind)} endpoint="treasury/vouchers/" row={null} defaults={{ kind: dialog.kind }} onSaved={done} submitLabel="ثبت" />}
      </Modal>
      <Modal open={dialog?.type === "pos"} onClose={close} title="تسویه کارتخوان">
        <ResourceForm fields={posSettleFields} endpoint="treasury/vouchers/" row={null} submit={{ method: "POST", path: "treasury/vouchers/settle-pos/" }} onSaved={done} submitLabel="ثبت تسویه" />
      </Modal>
      <Modal open={dialog?.type === "gateway"} onClose={close} title="تسویه درگاه اینترنتی">
        <ResourceForm fields={gatewaySettleFields} endpoint="treasury/vouchers/" row={null} submit={{ method: "POST", path: "treasury/vouchers/settle-gateway/" }} onSaved={done} submitLabel="ثبت تسویه" />
      </Modal>
      <Modal open={dialog?.type === "reverse"} onClose={close} title="برگشت سند">
        {dialog?.type === "reverse" && (
          <ResourceForm fields={reverseFields} endpoint="treasury/vouchers/" row={null} submit={{ method: "POST", path: `treasury/vouchers/${str(dialog.voucher, "id")}/reverse/` }} onSaved={done} submitLabel="برگشت" />
        )}
      </Modal>
    </div>
  );
}
