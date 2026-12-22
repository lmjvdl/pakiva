"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Modal } from "@/features/admin/components/ui/modal";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { num, str } from "@/features/admin/lib/row";
import { fieldClass } from "@/features/community/lib/field-class";
import { formatToman } from "@/lib/format";

const schema = z.object({
  adjustment: z.string().regex(/^-?\d*$/, "عدد صحیح وارد کنید (برای کسر، منفی بنویسید)."),
  adjustment_note: z.string().trim().max(300),
  reference: z.string().trim().max(100),
}).refine((values) => !Number(values.adjustment) || values.adjustment_note.length > 0, { path: ["adjustment_note"], message: "برای کسر یا افزودن مبلغ، توضیح بنویسید." });
type Values = z.infer<typeof schema>;

function RefundForm({ request, onSaved }: { request: Row; onSaved: () => void }) {
  const { register, control, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { adjustment: "0", adjustment_note: "", reference: "" } });
  const adjustment = Number(useWatch({ control, name: "adjustment" })) || 0;
  const base = num(request, "items_refund") + num(request, "shipping_refund");
  const onSubmit = handleSubmit(async (values) => {
    const result = await adminAction("POST", `returns/requests/${str(request, "id")}/refund/`, { ...values, adjustment: Number(values.adjustment) || 0 });
    if (result.ok) onSaved();
  });
  const errors = formState.errors;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-2 rounded-xl bg-surface-sunken p-3 text-sm">
        <dt className="text-fg-muted">کالاهای پذیرفته‌شده</dt><dd>{formatToman(num(request, "items_refund"))}</dd>
        <dt className="text-fg-muted">هزینه‌ی ارسال</dt><dd>{formatToman(num(request, "shipping_refund"))}</dd>
        <dt className="font-bold">مبلغ نهایی واریز</dt><dd className="font-bold">{formatToman(base + adjustment)}</dd>
        <dt className="text-fg-muted">شبا</dt><dd dir="ltr" className="text-start font-mono text-xs">{str(request, "refund_iban") || "ثبت نشده"}</dd>
        <dt className="text-fg-muted">صاحب حساب</dt><dd>{str(request, "refund_holder") || "—"}</dd>
      </dl>
      <p className="text-xs text-fg-muted">اگر سفارش با دیجی‌پی یا سلام‌پی پرداخت شده، مبلغ خودکار از همان درگاه برگردانده می‌شود و کد پیگیری لازم نیست. در غیر این صورت ابتدا مبلغ را از پنل بانکی به شبای بالا واریز کنید، سپس کد پیگیری را اینجا ثبت کنید. با ثبت، فروش در گزارش‌ها کم و مشتری مطلع می‌شود.</p>
      <label className="flex flex-col gap-1 text-xs text-fg-muted">کد پیگیری واریز (فقط برای واریز دستی)
        <input dir="ltr" {...register("reference")} className={fieldClass} />
        {errors.reference && <span role="alert" className="text-danger">{errors.reference.message}</span>}
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-xs text-fg-muted">تعدیل (تومان، اختیاری)
          <input dir="ltr" inputMode="numeric" {...register("adjustment")} className={fieldClass} />
          {errors.adjustment && <span role="alert" className="text-danger">{errors.adjustment.message}</span>}
        </label>
        <label className="flex flex-col gap-1 text-xs text-fg-muted">توضیح تعدیل
          <input {...register("adjustment_note")} className={fieldClass} />
          {errors.adjustment_note && <span role="alert" className="text-danger">{errors.adjustment_note.message}</span>}
        </label>
      </div>
      <Button type="submit" disabled={formState.isSubmitting} className="self-start">ثبت بازپرداخت</Button>
    </form>
  );
}

export function ReturnRefundModal({ request, open, onClose, onSaved }: { request: Row; open: boolean; onClose: () => void; onSaved: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="ثبت بازپرداخت">
      {open && <RefundForm request={request} onSaved={onSaved} />}
    </Modal>
  );
}
