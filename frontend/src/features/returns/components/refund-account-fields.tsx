"use client";

import type { UseFormRegister } from "react-hook-form";

import { fieldClass } from "@/features/community/lib/field-class";
import type { ReturnFormInput } from "@/features/returns/schemas";

interface RefundAccountFieldsProps {
  register: UseFormRegister<ReturnFormInput>;
  ibanError?: string;
}

/** Where the refund goes: IBAN (Sheba) and the account holder's name. */
export function RefundAccountFields({ register, ibanError }: RefundAccountFieldsProps) {
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="mb-1 text-sm font-medium">حساب دریافت وجه</legend>
      <div>
        <label htmlFor="refund_iban" className="mb-1 block text-xs text-fg-muted">شماره شبا (IR…)</label>
        <input id="refund_iban" dir="ltr" inputMode="text" autoComplete="off" placeholder="IR000000000000000000000000" {...register("refund_iban")} className={fieldClass} />
        {ibanError && <p role="alert" className="mt-1 text-xs text-danger">{ibanError}</p>}
      </div>
      <div>
        <label htmlFor="refund_holder" className="mb-1 block text-xs text-fg-muted">نام صاحب حساب</label>
        <input id="refund_holder" {...register("refund_holder")} className={fieldClass} />
      </div>
      <p className="text-xs text-fg-muted sm:col-span-2">وجه فقط به حسابی با نام خودتان بازگردانده می‌شود. می‌توانید شبا را بعداً هم در صفحه‌ی درخواست ثبت کنید.</p>
    </fieldset>
  );
}
