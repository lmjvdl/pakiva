import { PackageCheck, ShieldCheck, Truck } from "lucide-react";

import { strings } from "@/lib/strings";

/** What every order comes with, as a row of small tiles under the key specs (desktop). */
export function ProductAssurances({ inStock }: { inStock: boolean }) {
  const items = [
    { icon: ShieldCheck, text: strings.guaranteeOriginal },
    { icon: Truck, text: strings.shipNationwide },
    ...(inStock ? [{ icon: PackageCheck, text: strings.inStockNow }] : []),
  ];
  return (
    <ul className="mt-1 hidden flex-wrap gap-2 text-xs font-medium lg:flex">
      {items.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-2 rounded-xl border border-border bg-surface-raised px-3 py-2">
          <Icon aria-hidden className="size-4 shrink-0 text-primary-ink" />
          {text}
        </li>
      ))}
    </ul>
  );
}
