"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { NumericInput } from "@/components/ui/numeric-input";
import { PriceInput } from "@/components/ui/price-input";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";

const NUMBER = /^(\d+(\.\d+)?)?$/;

const schema = z
  .object({
    min: z.string().regex(NUMBER),
    max: z.string().regex(NUMBER),
  })
  .refine(({ min, max }) => !min || !max || Number(min) <= Number(max));

type PriceRangeValues = z.infer<typeof schema>;

interface PriceRangeFormProps {
  defaultMin: string;
  defaultMax: string;
  onApply: (min: string, max: string) => void;
  /** Smallest and largest value on offer, suggested inside the empty inputs. */
  limits?: { min: number | null; max: number | null };
  /** Measurements such as 6.7 inches instead of whole amounts. */
  decimal?: boolean;
}

const hint = (label: string, limit: number | null | undefined) => (typeof limit === "number" ? `${label} ${formatNumber(limit)}` : label);

/** Min/max inputs for the price (Toman) or a numeric attribute. */
export function PriceRangeForm({ defaultMin, defaultMax, onApply, limits, decimal = false }: PriceRangeFormProps) {
  const { control, handleSubmit, formState } = useForm<PriceRangeValues>({
    resolver: zodResolver(schema),
    defaultValues: { min: defaultMin, max: defaultMax },
  });
  const field =
    "h-10 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm outline-none transition-smooth focus:border-primary";
  return (
    <form onSubmit={handleSubmit(({ min, max }) => onApply(min, max))} className="flex flex-col gap-2">
      <div className="flex gap-2">
        {([["min", strings.minPrice], ["max", strings.maxPrice]] as const).map(([name, label]) => (
          <Controller key={name} control={control} name={name} render={({ field: { value, onChange } }) => {
            const shared = { value, onValueChange: onChange, placeholder: hint(label, limits?.[name]), "aria-label": label, className: field };
            return decimal ? <NumericInput decimal stepper={false} {...shared} /> : <PriceInput {...shared} />;
          }} />
        ))}
      </div>
      {!formState.isValid && formState.isSubmitted && <p className="text-xs text-danger">بازه نامعتبر است.</p>}
      <Button type="submit" variant="soft" className="h-9">
        {strings.apply}
      </Button>
    </form>
  );
}
