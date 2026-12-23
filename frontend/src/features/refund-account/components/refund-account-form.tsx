"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { RefundAccountFields } from "@/features/refund-account/components/refund-account-fields";
import { refundAccountSchema, type RefundAccount, type RefundAccountInput } from "@/features/refund-account/schemas";
import { notify, requestJson } from "@/lib/api/client";

interface RefundAccountFormProps {
  /** Endpoint that stores the account (PATCH). */
  path: string;
  iban: string;
  holder: string;
}

/** Give or correct the refund account of a return or a cancelled order until the money is sent. */
export function RefundAccountForm({ path, iban, holder }: RefundAccountFormProps) {
  const router = useRouter();
  const { register, control, handleSubmit, formState } = useForm<RefundAccountInput, unknown, RefundAccount>({
    resolver: zodResolver(refundAccountSchema), defaultValues: { refund_iban: iban, refund_holder: holder, owner_confirmed: false },
  });
  const typed = useWatch({ control, name: "refund_iban" });
  const save = handleSubmit(async (values) => {
    const result = await requestJson({ method: "PATCH", path, body: values, schema: z.unknown() });
    notify(result);
    if (result.ok) router.refresh();
  });
  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-3">
      <RefundAccountFields register={register} iban={typed} errors={formState.errors} />
      <Button type="submit" disabled={formState.isSubmitting} className="self-start">{iban ? "ویرایش شماره شبا" : "ثبت شماره شبا"}</Button>
    </form>
  );
}
