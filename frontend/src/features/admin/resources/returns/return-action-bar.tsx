"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/features/admin/components/ui/card";
import { TextActionModal } from "@/features/admin/resources/community/text-action-modal";
import { ReturnInspectionModal } from "@/features/admin/resources/returns/return-inspection-modal";
import { ReturnRefundModal } from "@/features/admin/resources/returns/return-refund-modal";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { str } from "@/features/admin/lib/row";

type Dialog = "approve" | "reject" | "receive" | "refund" | null;

const NEXT_STEP: Record<string, string> = {
  requested: "درخواست را بررسی کنید: تأیید یا رد (با ذکر دلیل برای مشتری).",
  approved: "منتظر رسیدن کالا هستیم. پس از رسیدن، کالا را بازرسی و ثبت کنید.",
  received: "کالا بازرسی شده است. مبلغ را واریز و کد پیگیری را ثبت کنید.",
};

/** Staff actions available for the current status of a request. */
export function ReturnActionBar({ request, onChanged }: { request: Row; onChanged: () => void }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const status = str(request, "status");
  const base = `returns/requests/${str(request, "id")}`;
  const close = () => setDialog(null);
  const done = () => { close(); onChanged(); };
  const post = (action: string) => async (response: string) => {
    const result = await adminAction("POST", `${base}/${action}/`, { response });
    if (result.ok) onChanged();
    return result.ok;
  };
  const text = NEXT_STEP[status];
  return (
    <Card title="مرحله‌ی بعد">
      <div className="flex flex-col gap-3 text-sm">
        <p className="text-fg-muted">{text ?? "این درخواست بسته شده است."}</p>
        <div className="flex flex-wrap gap-2">
          {status === "requested" && <Button onClick={() => setDialog("approve")}>تأیید درخواست</Button>}
          {status === "approved" && <Button onClick={() => setDialog("receive")}>ثبت دریافت و بازرسی</Button>}
          {status === "received" && <Button onClick={() => setDialog("refund")}>ثبت بازپرداخت</Button>}
          {(status === "requested" || status === "approved") && <Button variant="ghost" className="text-danger" onClick={() => setDialog("reject")}>رد درخواست</Button>}
        </div>
      </div>
      <TextActionModal open={dialog === "approve"} onClose={close} title="تأیید درخواست" label="پیام به مشتری (اختیاری)" submitLabel="تأیید" required={false} onSubmit={post("approve")} />
      <TextActionModal open={dialog === "reject"} onClose={close} title="رد درخواست" label="دلیل رد برای مشتری" submitLabel="رد درخواست" onSubmit={post("reject")} />
      <ReturnInspectionModal request={request} open={dialog === "receive"} onClose={close} onSaved={done} />
      <ReturnRefundModal request={request} open={dialog === "refund"} onClose={close} onSaved={done} />
    </Card>
  );
}
