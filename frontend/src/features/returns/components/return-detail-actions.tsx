"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { notify, requestJson } from "@/lib/api/client";
import { fieldClass } from "@/features/community/lib/field-class";
import { RefundAccountForm } from "@/features/refund-account/components/refund-account-form";
import { returnRequestSchema, type ReturnRequest } from "@/features/returns/schemas";

const schema = z.object({
  return_tracking_code: z.string().trim().max(60),
});
type Values = z.infer<typeof schema>;

const EDITABLE = new Set(["requested", "approved", "received"]);
const CANCELLABLE = new Set(["requested", "approved"]);

/** Customer follow-up on an open request: tracking code of the parcel, refund account, and cancel. */
export function ReturnDetailActions({ request }: { request: ReturnRequest }) {
  const router = useRouter();
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { return_tracking_code: request.return_tracking_code },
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
  return (
    <section className="flex flex-col gap-5 rounded-card border border-border bg-surface-raised p-4">
      {request.status === "approved" && (
        <form onSubmit={save} noValidate className="flex flex-col gap-2">
          <label htmlFor="tracking" className="text-sm font-bold">کد رهگیری مرسوله‌ی ارسالی شما</label>
          <input id="tracking" dir="ltr" {...register("return_tracking_code")} className={fieldClass} />
          <Button type="submit" disabled={formState.isSubmitting} className="self-start">ثبت کد رهگیری</Button>
        </form>
      )}
      <RefundAccountForm key={request.refund_iban} path={path} iban={request.refund_iban} holder={request.refund_holder} />
      {CANCELLABLE.has(request.status) && <Button variant="ghost" onClick={cancel} className="self-start text-danger">لغو درخواست</Button>}
    </section>
  );
}
