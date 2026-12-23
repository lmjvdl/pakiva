import { FreightContact } from "@/components/ui/freight-contact";
import { cn } from "@/lib/cn";
import { formatToman } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { ShippingOption } from "@/features/checkout/schemas";

interface ShippingOptionsProps {
  options: ShippingOption[];
  selectedId: number;
  onSelect: (id: number) => void;
}

function amountLabel(option: ShippingOption): string {
  if (option.needs_coordination) return strings.shippingCoordinated;
  if (option.pay_on_delivery) return strings.payOnDelivery;
  return option.amount === 0 ? strings.free : formatToman(option.amount);
}

/** Radio list of the shipping methods quoted for the chosen address. */
export function ShippingOptions({ options, selectedId, onSelect }: ShippingOptionsProps) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-bold">{strings.chooseShipping}</legend>
      {options.map((option) => (
        <div key={option.id} className={cn("transition-smooth flex flex-col gap-2 rounded-card border p-3 text-sm", selectedId === option.id ? "border-primary bg-primary-soft" : "border-border bg-surface-raised")}>
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="flex items-center gap-3">
              <input type="radio" name="shipping" checked={selectedId === option.id} onChange={() => onSelect(option.id)} className="accent-primary" />
              {option.title}
            </span>
            <span>{amountLabel(option)}</span>
          </label>
          {selectedId === option.id && option.note && <p className="text-fg-muted">{option.note}</p>}
          {selectedId === option.id && (option.needs_coordination || option.pay_on_delivery) && <FreightContact stage={option.needs_coordination ? "before" : "on_delivery"} />}
        </div>
      ))}
    </fieldset>
  );
}
