"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { NumericInput } from "@/components/ui/numeric-input";
import { OtpInput } from "@/components/ui/otp-input";
import { publicEnv } from "@/lib/env/public";
import { notify, postJson, requestJson } from "@/lib/api/client";
import { useCountdown } from "@/lib/hooks/use-countdown";
import { toPersianDigits } from "@/lib/format";
import { cartSchema } from "@/features/cart/schemas";
import { clearGuestItems, loadGuestItems } from "@/features/cart/lib/guest-cart";
import { requestOtp } from "@/features/auth/lib/request-otp";
import { useWebOtp } from "@/features/auth/hooks/use-web-otp";
import { strings } from "@/lib/strings";
import { codeSchema, requestOtpSchema, sessionResponseSchema, type RequestOtpInput } from "@/features/auth/schemas";

const RESEND_SECONDS = 60;
const MOBILE_LENGTH = 11;

const inputClass =
  "h-13 w-full rounded-2xl border border-border bg-surface text-lg outline-none transition-smooth focus:border-primary focus:ring-4 focus:ring-primary-soft";

/** Two-step mobile OTP login. All feedback text comes from the backend. */
export function LoginForm({ next }: { next: string }) {
  const [step, setStep] = useState<{ mobile: string; fakeCode: string | null } | null>(null);
  return step === null ? (
    <MobileStep onSent={(mobile, fakeCode) => setStep({ mobile, fakeCode })} />
  ) : (
    <CodeStep mobile={step.mobile} fakeCode={step.fakeCode} next={next} onEdit={() => setStep(null)} />
  );
}

function Heading({ title, hint }: { title: string; hint: ReactNode }) {
  return (
    <header className="flex flex-col gap-2">
      <h1 className="text-2xl leading-9 font-black">{title}</h1>
      <p className="text-sm leading-7 text-fg-muted">{hint}</p>
    </header>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children}
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}

function MobileStep({ onSent }: { onSent: (mobile: string, fakeCode: string | null) => void }) {
  const { control, handleSubmit, formState } = useForm<RequestOtpInput, unknown, { mobile: string }>({
    resolver: zodResolver(requestOtpSchema),
    defaultValues: { mobile: "" },
  });
  const onSubmit = handleSubmit(async ({ mobile }) => {
    const sent = await requestOtp(mobile);
    if (sent.ok) onSent(mobile, sent.fakeCode);
  });
  return (
    <form onSubmit={onSubmit} className="flex animate-fade-up flex-col gap-6" noValidate>
      <Heading title={strings.loginHeading} hint={strings.loginHint} />
      <Field id="mobile" label={strings.mobile} error={formState.errors.mobile?.message}>
        <div dir="ltr" className="relative">
          <Smartphone aria-hidden className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-fg-muted" />
          <Controller
            control={control}
            name="mobile"
            render={({ field: { value, onChange } }) => (
              <NumericInput id="mobile" stepper={false} value={value} onValueChange={onChange} maxLength={MOBILE_LENGTH} autoComplete="tel" placeholder="09123456789" autoFocus className={`${inputClass} ps-12 pe-4 tracking-wider`} />
            )}
          />
        </div>
      </Field>
      <Button type="submit" disabled={formState.isSubmitting} className="h-13 rounded-2xl text-base font-bold">{strings.sendCode}</Button>
      <p className="text-center text-xs leading-6 text-fg-muted">{strings.loginTerms}</p>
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

function ResendButton({ mobile }: { mobile: string }) {
  const { remaining, restart } = useCountdown(RESEND_SECONDS);
  const [busy, setBusy] = useState(false);
  const resend = async () => {
    setBusy(true);
    const sent = await requestOtp(mobile);
    setBusy(false);
    if (sent.ok) restart();
  };
  if (remaining > 0) {
    return <p className="text-center text-sm text-fg-muted">{strings.resendIn} <b dir="ltr">{toPersianDigits(String(remaining))}</b> ثانیه</p>;
  }
  return <Button variant="ghost" disabled={busy} onClick={resend} className="text-primary-ink">{strings.resendCode}</Button>;
}

function CodeStep({ mobile, fakeCode, next, onEdit }: { mobile: string; fakeCode: string | null; next: string; onEdit: () => void }) {
  const router = useRouter();
  const { control, handleSubmit, formState, setValue } = useForm<{ code: string }, unknown, { code: string }>({
    resolver: zodResolver(codeFormSchema),
    defaultValues: { code: fakeCode ?? "" },
  });
  const fillFromSms = useCallback((code: string) => setValue("code", code, { shouldValidate: true }), [setValue]);
  useWebOtp(fillFromSms);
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
    <form onSubmit={onSubmit} className="flex animate-fade-up flex-col gap-6" noValidate>
      <button type="button" onClick={onEdit} className="transition-smooth flex w-fit items-center gap-1.5 text-sm text-primary-ink hover:opacity-70">
        <ArrowRight aria-hidden className="size-4" />
        {strings.editNumber}
      </button>
      <Heading title={strings.codeHeading} hint={<>{strings.codeSentTo} <b dir="ltr" className="text-fg">{toPersianDigits(mobile)}</b></>} />
      {fakeCode && (
        <p role="note" className="rounded-2xl bg-primary-soft p-3 text-center text-xs leading-6 text-primary-ink">
          حالت آزمایشی: پیامکی ارسال نمی‌شود. کد تأیید <b dir="ltr">{fakeCode}</b> به‌طور خودکار وارد شده است؛ فقط «ورود» را بزنید.
        </p>
      )}
      <div className="flex flex-col gap-2">
        <span id="code-label" className="text-sm font-medium">{strings.code}</span>
        <Controller
          control={control}
          name="code"
          render={({ field: { value, onChange } }) => (
            <OtpInput labelledBy="code-label" length={publicEnv.NEXT_PUBLIC_OTP_LENGTH} value={value} onChange={onChange} invalid={Boolean(formState.errors.code)} autoFocus />
          )}
        />
        {formState.errors.code && <p role="alert" className="text-xs text-danger">{formState.errors.code.message}</p>}
      </div>
      <Button type="submit" disabled={formState.isSubmitting} className="h-13 rounded-2xl text-base font-bold">{strings.confirmCode}</Button>
      <ResendButton mobile={mobile} />
    </form>
  );
}
