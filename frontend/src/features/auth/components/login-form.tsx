"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { notify, postJson, requestJson } from "@/lib/api/client";
import { cartSchema } from "@/features/cart/schemas";
import { clearGuestItems, loadGuestItems } from "@/features/cart/lib/guest-cart";
import { strings } from "@/lib/strings";
import {
  codeSchema,
  otpRequestResponseSchema,
  requestOtpSchema,
  sessionResponseSchema,
  type RequestOtpInput,
} from "@/features/auth/schemas";

const inputClass =
  "h-12 w-full rounded-xl border border-border bg-surface px-4 text-center text-lg tracking-widest outline-none transition-smooth focus:border-primary";

/** Two-step mobile OTP login. All feedback text comes from the backend. */
export function LoginForm({ next }: { next: string }) {
  const [step, setStep] = useState<{ mobile: string; fakeCode: string | null } | null>(null);
  return step === null ? (
    <MobileStep onSent={(mobile, fakeCode) => setStep({ mobile, fakeCode })} />
  ) : (
    <CodeStep mobile={step.mobile} fakeCode={step.fakeCode} next={next} onEdit={() => setStep(null)} />
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

function MobileStep({ onSent }: { onSent: (mobile: string, fakeCode: string | null) => void }) {
  const { register, handleSubmit, formState } = useForm<RequestOtpInput, unknown, { mobile: string }>({
    resolver: zodResolver(requestOtpSchema),
    defaultValues: { mobile: "" },
  });
  const onSubmit = handleSubmit(async ({ mobile }) => {
    const result = await postJson("/accounts/otp/request/", { mobile }, otpRequestResponseSchema);
    notify(result);
    if (result.ok) onSent(mobile, result.data?.fake_code ?? null);
  });
  return (
    <form onSubmit={onSubmit} className="mx-auto flex w-full max-w-sm flex-col gap-4" noValidate>
      <Field id="mobile" label={strings.mobile} error={formState.errors.mobile?.message}>
        <input id="mobile" {...register("mobile")} inputMode="numeric" autoComplete="tel" dir="ltr" placeholder="09123456789" autoFocus className={inputClass} />
      </Field>
      <Button type="submit" disabled={formState.isSubmitting} className="h-12">{strings.sendCode}</Button>
    </form>
  );
}

/** Move the localStorage guest cart into the server cart right after login. */
async function mergeGuestCart(): Promise<void> {
  const items = loadGuestItems();
  if (items.length === 0) return;
  const result = await requestJson({ method: "POST", path: "/cart/merge/", body: { items }, schema: cartSchema });
  notify(result);
  if (result.ok) clearGuestItems();
}

const codeFormSchema = z.object({ code: codeSchema });

function CodeStep({ mobile, fakeCode, next, onEdit }: { mobile: string; fakeCode: string | null; next: string; onEdit: () => void }) {
  const router = useRouter();
  const { register, handleSubmit, formState } = useForm<{ code: string }, unknown, { code: string }>({
    resolver: zodResolver(codeFormSchema),
    defaultValues: { code: fakeCode ?? "" },
  });
  const onSubmit = handleSubmit(async ({ code }) => {
    const result = await postJson("/session/verify", { mobile, code }, sessionResponseSchema, "");
    notify(result);
    if (result.ok) {
      await mergeGuestCart();
      router.replace(next);
      router.refresh();
    }
  });
  return (
    <form onSubmit={onSubmit} className="mx-auto flex w-full max-w-sm animate-fade-up flex-col gap-4" noValidate>
      <p dir="ltr" className="text-center text-sm text-fg-muted">{mobile}</p>
      {fakeCode && (
        <p role="note" className="rounded-xl bg-primary-soft p-3 text-center text-xs leading-6 text-primary-ink">
          حالت آزمایشی: پیامکی ارسال نمی‌شود. کد تأیید <b dir="ltr">{fakeCode}</b> به‌طور خودکار وارد شده است؛ فقط «ورود» را بزنید.
        </p>
      )}
      <Field id="code" label={strings.code} error={formState.errors.code?.message}>
        <input id="code" {...register("code")} inputMode="numeric" autoComplete="one-time-code" dir="ltr" autoFocus className={inputClass} />
      </Field>
      <Button type="submit" disabled={formState.isSubmitting} className="h-12">{strings.confirmCode}</Button>
      <button type="button" onClick={onEdit} className="text-sm text-primary-ink">{strings.editNumber}</button>
    </form>
  );
}
