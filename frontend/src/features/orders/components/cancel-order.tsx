"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { fieldClass } from "@/features/community/lib/field-class";
import { orderSchema, type Order } from "@/features/orders/schemas";
import { RefundAccountFields } from "@/features/refund-account/components/refund-account-fields";
import { refundAccountShape } from "@/features/refund-account/schemas";
import { notify, requestJson } from "@/lib/api/client";
import { formatToman } from "@/lib/format";

const cancelSchema = z.object({ ...refundAccountShape, reason: z.string().trim().max(500) });
type CancelInput = z.input<typeof cancelSchema>;
type CancelValues = z.output<typeof cancelSchema>;

const DANGER = "bg-danger text-danger-fg hover:bg-danger hover:text-danger-fg hover:opacity-90";

async function requestCancel(number: string, body: object): Promise<boolean> {
  const result = await requestJson({ method: "POST", path: `/shop/orders/${number}/cancel/`, body, schema: orderSchema });
  notify(result);
  return result.ok;
}

function PaidCancelForm({ order, onClose }: { order: Order; onClose: () => void }) {
  const router = useRouter();
  const { register, control, handleSubmit, formState } = useForm<CancelInput, unknown, CancelValues>({
    resolver: zodResolver(cancelSchema), defaultValues: { reason: "", refund_iban: "", refund_holder: "", owner_confirmed: false },
  });
  const iban = useWatch({ control, name: "refund_iban" });
  const submit = handleSubmit(async (values) => {
    if (await requestCancel(order.number, values)) router.refresh();
  });
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <p className="text-sm leading-7 text-fg-muted">سفارش همین حالا لغو می‌شود و مبلغ <b className="text-fg">{formatToman(order.total)}</b> به حساب شما بازمی‌گردد. لغو سفارش برگشت‌پذیر نیست.</p>
      <div>
        <label htmlFor="cancel_reason" className="mb-1 block text-xs text-fg-muted">دلیل لغو (اختیاری)</label>
        <textarea id="cancel_reason" rows={2} {...register("reason")} className={fieldClass} />
      </div>
      <RefundAccountFields register={register} iban={iban} errors={formState.errors} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={formState.isSubmitting} className={DANGER}>لغو سفارش و بازگشت وجه</Button>
        <Button variant="soft" onClick={onClose}>انصراف</Button>
      </div>
    </form>
  );
}

function UnpaidCancelForm({ order, onClose }: { order: Order; onClose: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    const cancelled = await requestCancel(order.number, {});
    setBusy(false);
    if (cancelled) router.refresh();
  };
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-7 text-fg-muted">سفارش هنوز ثبت نهایی نشده است. با لغو آن، کالاها دیگر برای شما نگه داشته نمی‌شوند.</p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => void submit()} className={DANGER}>لغو سفارش</Button>
        <Button variant="soft" onClick={onClose}>انصراف</Button>
      </div>
    </div>
  );
}

/** Lets the customer call the order off until it is shipped; a paid one asks for the account the money goes back to. */
export function CancelOrder({ order }: { order: Order }) {
  const [open, setOpen] = useState(false);
  if (!order.can_cancel) return null;
  if (!open) {
    return (
      <Button variant="ghost" onClick={() => setOpen(true)} className="self-start px-3 text-danger">
        <CircleX aria-hidden className="size-4" />درخواست لغو سفارش
      </Button>
    );
  }
  const Form = order.status === "pending_payment" ? UnpaidCancelForm : PaidCancelForm;
  return (
    <section className="animate-fade-up flex flex-col gap-3 rounded-card border border-danger/50 bg-surface-raised p-4">
      <h2 className="font-bold">لغو سفارش</h2>
      <Form order={order} onClose={() => setOpen(false)} />
    </section>
  );
}
