import { cn } from "@/lib/cn";
import { formatToman } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { ShippingOption } from "@/features/checkout/schemas";

interface ShippingOptionsProps {
  options: ShippingOption[];
  selectedId: number;
  onSelect: (id: number) => void;
}

/** Radio list of the shipping methods quoted for the chosen address. */
export function ShippingOptions({ options, selectedId, onSelect }: ShippingOptionsProps) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-bold">{strings.chooseShipping}</legend>
      {options.map((option) => (
        <label
          key={option.id}
          className={cn("transition-smooth flex cursor-pointer items-center justify-between gap-3 rounded-card border p-3 text-sm", selectedId === option.id ? "border-primary bg-primary-soft" : "border-border bg-surface-raised")}
        >
          <span className="flex items-center gap-3">
            <input type="radio" name="shipping" checked={selectedId === option.id} onChange={() => onSelect(option.id)} className="accent-primary" />
            {option.title}
          </span>
          <span>{option.amount === 0 ? strings.free : formatToman(option.amount)}</span>
        </label>
      ))}
    </fieldset>
  );
}
