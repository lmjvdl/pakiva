import { CircleCheck, TriangleAlert } from "lucide-react";
import type { UseFormRegisterReturn } from "react-hook-form";

import { fieldClass } from "@/features/community/lib/field-class";
import { bankOfIban } from "@/features/refund-account/lib/iban";

type FieldName = "refund_iban" | "refund_holder" | "owner_confirmed";

interface RefundAccountFieldsProps {
  register: (name: FieldName) => UseFormRegisterReturn;
  /** The IBAN as typed, to name its bank as soon as it is valid. */
  iban: string;
  errors: Partial<Record<FieldName, { message?: string }>>;
}

const FieldError = ({ id, message }: { id: string; message?: string }) => (message ? <p id={id} role="alert" className="mt-1 text-xs text-danger">{message}</p> : null);

/** Where the refund goes: Sheba, its holder, and the confirmation that the account belongs to the buyer. */
export function RefundAccountFields({ register, iban, errors }: RefundAccountFieldsProps) {
  const bank = bankOfIban(iban);
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="mb-2 text-sm font-bold">حساب بازگشت وجه</legend>
      <p className="flex items-start gap-2 rounded-xl border border-warning bg-warning/15 p-3 text-sm leading-7 sm:col-span-2">
        <TriangleAlert aria-hidden className="mt-1 size-4 shrink-0" />
        <span>شماره شبا <b>حتماً باید به نام شخصی باشد که سفارش را ثبت کرده است</b>. به حساب افراد دیگر واریز نمی‌شود.</span>
      </p>
      <div className="sm:col-span-2">
        <label htmlFor="refund_iban" className="mb-1 block text-xs text-fg-muted">شماره شبا *</label>
        <input
          id="refund_iban" dir="ltr" inputMode="numeric" autoComplete="off" placeholder="IR00 0000 0000 0000 0000 0000 00" maxLength={40}
          aria-invalid={Boolean(errors.refund_iban)} aria-describedby="refund_iban_error" {...register("refund_iban")} className={fieldClass}
        />
        {bank && <p className="mt-1 flex items-center gap-1 text-xs text-success"><CircleCheck aria-hidden className="size-4" />بانک {bank}</p>}
        <FieldError id="refund_iban_error" message={errors.refund_iban?.message} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="refund_holder" className="mb-1 block text-xs text-fg-muted">نام و نام خانوادگی صاحب حساب *</label>
        <input id="refund_holder" autoComplete="name" aria-invalid={Boolean(errors.refund_holder)} aria-describedby="refund_holder_error" {...register("refund_holder")} className={fieldClass} />
        <FieldError id="refund_holder_error" message={errors.refund_holder?.message} />
      </div>
      <div className="sm:col-span-2">
        <label className="flex min-h-11 cursor-pointer items-start gap-2 text-sm leading-7">
          <input type="checkbox" {...register("owner_confirmed")} aria-describedby="owner_confirmed_error" className="mt-1.5 size-4 shrink-0 accent-primary" />
          تأیید می‌کنم این حساب به نام خودم، یعنی ثبت‌کننده‌ی همین سفارش، است.
        </label>
        <FieldError id="owner_confirmed_error" message={errors.owner_confirmed?.message} />
      </div>
    </fieldset>
  );
}
