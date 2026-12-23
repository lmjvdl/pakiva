"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { notify, requestJson } from "@/lib/api/client";
import { attachedFiles } from "@/lib/form-files";
import { fieldClass } from "@/features/community/lib/field-class";
import type { Order } from "@/features/orders/schemas";
import { RefundAccountFields } from "@/features/refund-account/components/refund-account-fields";
import { ReturnLineCard } from "@/features/returns/components/return-line-card";
import { ReturnPhotoInput } from "@/features/returns/components/return-photo-input";
import { buildReturnBody, needsPhoto } from "@/features/returns/lib/build-body";
import {
  returnFormSchema, returnRequestSchema, type ReturnFormInput, type ReturnFormValues, type ReturnPolicy,
} from "@/features/returns/schemas";

interface ReturnFormProps {
  order: Order;
  policy: ReturnPolicy;
}

/** New return request: choose lines, reasons, evidence photos and the refund account. */
export function ReturnForm({ order, policy }: ReturnFormProps) {
  const router = useRouter();
  const [photoError, setPhotoError] = useState<string>();
  const lines = order.items.filter((item) => item.returnable_quantity > 0);
  const photoReasons = new Set(policy.reasons.filter((reason) => reason.requires_photo).map((reason) => String(reason.id)));
  const { register, control, handleSubmit, formState } = useForm<ReturnFormInput, unknown, ReturnFormValues>({
    resolver: zodResolver(returnFormSchema),
    defaultValues: {
      lines: lines.map((item) => ({ order_item: item.id, selected: lines.length === 1, quantity: "1", reason: "", note: "" })),
      note: "", refund_iban: "", refund_holder: "", owner_confirmed: false,
    },
  });
  const watched = useWatch({ control, name: "lines" });
  const iban = useWatch({ control, name: "refund_iban" });
  const photoRequired = needsPhoto({ lines: watched }, photoReasons);

  const onSubmit = handleSubmit(async (values, event) => {
    const photos = attachedFiles(event, "photos");
    if (photoRequired && photos.length === 0) return setPhotoError("برای دلیل انتخاب‌شده، ارسال حداقل یک تصویر لازم است.");
    setPhotoError(undefined);
    const result = await requestJson({ method: "POST", path: "/returns/requests/", body: buildReturnBody(order.number, values, photos), schema: returnRequestSchema });
    notify(result);
    if (result.ok) router.replace(`/returns/${result.data.number}`);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">کدام کالاها را مرجوع می‌کنید؟</h2>
        <ul className="flex flex-col gap-2">
          {lines.map((item, index) => (
            <ReturnLineCard key={item.id} index={index} item={item} selected={Boolean(watched[index]?.selected)} reasons={policy.reasons} control={control} register={register} errors={formState.errors} />
          ))}
        </ul>
        {formState.errors.lines?.root?.message && <p role="alert" className="text-xs text-danger">{formState.errors.lines.root.message}</p>}
        {typeof formState.errors.lines?.message === "string" && <p role="alert" className="text-xs text-danger">{formState.errors.lines.message}</p>}
      </section>
      <ReturnPhotoInput required={photoRequired} error={photoError} />
      <div>
        <label htmlFor="note" className="mb-1 block text-xs text-fg-muted">توضیحات تکمیلی (اختیاری)</label>
        <textarea id="note" rows={3} {...register("note")} className={fieldClass} />
      </div>
      <RefundAccountFields register={register} iban={iban} errors={formState.errors} />
      <Button type="submit" disabled={formState.isSubmitting}>ثبت درخواست مرجوعی</Button>
    </form>
  );
}
