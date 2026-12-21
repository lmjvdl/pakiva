"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { notify, requestJson } from "@/lib/api/client";
import { fieldClass } from "@/features/community/lib/field-class";
import { isValidIban } from "@/features/returns/lib/iban";
import { returnRequestSchema, type ReturnRequest } from "@/features/returns/schemas";

const schema = z.object({
  return_tracking_code: z.string().trim().max(60),
  refund_iban: z.string().trim().refine((value) => value === "" || isValidIban(value), "شماره شبا نامعتبر است."),
  refund_holder: z.string().trim().max(100),
});
type Values = z.infer<typeof schema>;

const EDITABLE = new Set(["requested", "approved", "received"]);
const CANCELLABLE = new Set(["requested", "approved"]);

/** Customer follow-up on an open request: tracking code of the parcel, refund account, and cancel. */
export function ReturnDetailActions({ request }: { request: ReturnRequest }) {
  const router = useRouter();
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { return_tracking_code: request.return_tracking_code, refund_iban: request.refund_iban, refund_holder: request.refund_holder },
  });
  const path = `/returns/requests/${request.number}/`;

  const save = handleSubmit(async (values) => {
    const result = await requestJson({ method: "PATCH", path, body: values, schema: returnRequestSchema });
    notify(result);
    if (result.ok) router.refresh();
  });
  const cancel = async () => {
    const result = await requestJson({ method: "POST", path: `${path}cancel/`, schema: returnRequestSchema });
    notify(result);
    if (result.ok) router.refresh();
  };

  if (!EDITABLE.has(request.status)) return null;
  const showTracking = request.status === "approved";
  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4">
      <h2 className="text-sm font-bold">تکمیل اطلاعات</h2>
      {showTracking && (
        <div>
          <label htmlFor="tracking" className="mb-1 block text-xs text-fg-muted">کد رهگیری مرسوله‌ی ارسالی شما</label>
          <input id="tracking" dir="ltr" {...register("return_tracking_code")} className={fieldClass} />
        </div>
      )}
      <div>
        <label htmlFor="iban" className="mb-1 block text-xs text-fg-muted">شماره شبا برای بازپرداخت</label>
        <input id="iban" dir="ltr" placeholder="IR000000000000000000000000" {...register("refund_iban")} className={fieldClass} />
        {formState.errors.refund_iban && <p role="alert" className="mt-1 text-xs text-danger">{formState.errors.refund_iban.message}</p>}
      </div>
      <div>
        <label htmlFor="holder" className="mb-1 block text-xs text-fg-muted">نام صاحب حساب</label>
        <input id="holder" {...register("refund_holder")} className={fieldClass} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={formState.isSubmitting}>ذخیره</Button>
        {CANCELLABLE.has(request.status) && <Button variant="ghost" onClick={cancel} className="text-danger">لغو درخواست</Button>}
      </div>
    </form>
  );
}
