"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { PriceInput } from "@/components/ui/price-input";
import { strings } from "@/lib/strings";

const schema = z
  .object({
    min: z.string().regex(/^\d*$/),
    max: z.string().regex(/^\d*$/),
  })
  .refine(({ min, max }) => !min || !max || Number(min) <= Number(max));

type PriceRangeValues = z.infer<typeof schema>;

interface PriceRangeFormProps {
  defaultMin: string;
  defaultMax: string;
  onApply: (min: string, max: string) => void;
}

/** Min/max price inputs (Toman). */
export function PriceRangeForm({ defaultMin, defaultMax, onApply }: PriceRangeFormProps) {
  const { control, handleSubmit, formState } = useForm<PriceRangeValues>({
    resolver: zodResolver(schema),
    defaultValues: { min: defaultMin, max: defaultMax },
  });
  const field =
    "h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm outline-none transition-smooth focus:border-primary";
  return (
    <form onSubmit={handleSubmit(({ min, max }) => onApply(min, max))} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Controller control={control} name="min" render={({ field: { value, onChange } }) => (
          <PriceInput value={value} onValueChange={onChange} placeholder={strings.minPrice} aria-label={strings.minPrice} className={field} />
        )} />
        <Controller control={control} name="max" render={({ field: { value, onChange } }) => (
          <PriceInput value={value} onValueChange={onChange} placeholder={strings.maxPrice} aria-label={strings.maxPrice} className={field} />
        )} />
      </div>
      {!formState.isValid && formState.isSubmitted && <p className="text-xs text-danger">بازه قیمت نامعتبر است.</p>}
      <Button type="submit" variant="soft" className="h-9">
        {strings.apply}
      </Button>
    </form>
  );
}
