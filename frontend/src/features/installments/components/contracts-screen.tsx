"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDay, formatToman } from "@/lib/format";
import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import type { Column } from "@/features/admin/components/ui/data-table";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { Modal } from "@/features/admin/components/ui/modal";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge, type Tone } from "@/features/admin/components/ui/tone-badge";
import type { Row } from "@/features/admin/lib/api";
import { useListParam } from "@/features/admin/lib/list-url";
import { num, str } from "@/features/admin/lib/row";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";
import { contractsTour } from "@/features/accounting/lib/tours";
import { ContractDetail } from "@/features/installments/components/contract-detail";
import { collectFields, contractFields, contractPayload, contractStatusOptions, settleFields } from "@/features/installments/lib/installment-config";

type Dialog = { type: "new" } | { type: "detail"; contract: Row } | { type: "collect" | "settle"; contract: Row } | null;

const statusTone: Record<string, Tone> = { active: "primary", settled: "success", cancelled: "neutral" };

/** Installment contracts: list, new contract, collection and early settlement. */
export function ContractsScreen() {
  const [status, setStatus] = useListParam("status");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [version, setVersion] = useState(0);
  const tour = useTour(contractsTour);
  const close = () => setDialog(null);
  const done = () => {
    close();
    setVersion((v) => v + 1);
  };
  const columns: Column[] = [
    { key: "number", label: "قرارداد", primary: true },
    { key: "party_name", label: "مشتری" },
    { key: "total_payable", label: "مبلغ اقساط", render: (row) => formatToman(num(row, "total_payable")) },
    { key: "paid_total", label: "پرداخت‌شده", render: (row) => formatToman(num(row, "paid_total")) },
    { key: "contract_date", label: "تاریخ", render: (row) => formatDay(str(row, "contract_date")) },
    { key: "status", label: "وضعیت", render: (row) => <ToneBadge tone={statusTone[str(row, "status")] ?? "neutral"}>{str(row, "status_label")}</ToneBadge> },
    { key: "actions", label: "", render: (row) => <Button variant="ghost" className="h-8 px-2 text-xs" onClick={() => setDialog({ type: "detail", contract: row })}>جزئیات و اقساط</Button> },
  ];
  const path = (row: Row, action: string) => `installments/contracts/${str(row, "id")}/${action}/`;
  return (
    <div>
      <PageHeader title="قراردادهای اقساطی" description="فروش اقساطی با سود ثابت یا کاهشی؛ سود هر قسط هنگام وصول به درآمد منتقل می‌شود." actions={<><TourHelpButton tour={tour} /><Button data-tour="contract-new" onClick={() => setDialog({ type: "new" })}>قرارداد جدید</Button></>} />
      <div data-tour="contracts-table">
      <ResourceList
        key={version} endpoint="installments/contracts/" columns={columns} searchable params={{ status: status || undefined }}
        filters={<FilterSelect label="وضعیت" value={status} options={contractStatusOptions} onChange={setStatus} />}
      />
      </div>
      <Tour tour={tour} />
      <Modal open={dialog?.type === "new"} onClose={close} title="قرارداد اقساطی جدید" wide>
        <ResourceForm fields={contractFields} endpoint="installments/contracts/" row={null} transform={contractPayload} onSaved={done} submitLabel="ثبت قرارداد" />
      </Modal>
      <Modal open={dialog?.type === "detail"} onClose={close} title="جزئیات قرارداد" wide>
        {dialog?.type === "detail" && <ContractDetail contract={dialog.contract} onCollect={() => setDialog({ type: "collect", contract: dialog.contract })} onSettle={() => setDialog({ type: "settle", contract: dialog.contract })} />}
      </Modal>
      <Modal open={dialog?.type === "collect"} onClose={close} title="دریافت قسط">
        {dialog?.type === "collect" && <ResourceForm fields={collectFields} endpoint="installments/contracts/" row={null} submit={{ method: "POST", path: path(dialog.contract, "collect") }} onSaved={done} submitLabel="ثبت دریافت" />}
      </Modal>
      <Modal open={dialog?.type === "settle"} onClose={close} title="تسویه زودتر از موعد">
        {dialog?.type === "settle" && <ResourceForm fields={settleFields} endpoint="installments/contracts/" row={null} submit={{ method: "POST", path: path(dialog.contract, "settle-early") }} onSaved={done} submitLabel="تسویه" />}
      </Modal>
    </div>
  );
}
