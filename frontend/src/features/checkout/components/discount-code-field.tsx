"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { notify, requestJson } from "@/lib/api/client";
import { discountCheckSchema } from "@/features/checkout/schemas";
import { strings } from "@/lib/strings";

const formSchema = z.object({ code: z.string().trim().min(1) });
type FormValues = z.infer<typeof formSchema>;

interface DiscountCodeFieldProps {
  itemsTotal: number;
  /** The applied code, or an empty string. */
  code: string;
  onChange: (code: string) => void;
}

/** Enter a discount code; the backend validates it and its message is shown as-is. */
export function DiscountCodeField({ itemsTotal, code, onChange }: DiscountCodeFieldProps) {
  const { register, handleSubmit, reset, formState } = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: { code: "" } });
  const apply = handleSubmit(async (values) => {
    const result = await requestJson({ method: "POST", path: "/marketing/discount/check/", body: { code: values.code, items_total: itemsTotal }, schema: discountCheckSchema });
    notify(result);
    if (!result.ok) return;
    onChange(result.data.code);
    reset();
  });

  if (code) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-border bg-primary-soft px-3 py-2 text-sm">
        <span><span className="text-fg-muted">{strings.discountCode}: </span><b dir="ltr">{code}</b></span>
        <Button type="button" variant="ghost" onClick={() => onChange("")}>{strings.removeDiscountCode}</Button>
      </div>
    );
  }
  return (
    <form onSubmit={apply} noValidate className="flex gap-2">
      <input
        {...register("code")}
        dir="ltr"
        aria-label={strings.discountCode}
        placeholder={strings.discountCodePlaceholder}
        className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary"
      />
      <Button type="submit" variant="soft" disabled={formState.isSubmitting}>{strings.applyDiscountCode}</Button>
    </form>
  );
}
