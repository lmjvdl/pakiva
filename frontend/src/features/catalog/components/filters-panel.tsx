"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import { PriceRangeForm } from "@/features/catalog/components/price-range-form";
import type { Facets } from "@/features/catalog/schemas";

interface FiltersPanelProps {
  facets: Facets;
  hideDiscountToggle?: boolean;
}

/** URL-driven filters built from the backend facets (brand, price, dynamic attributes). */
export function FiltersPanel({ facets, hideDiscountToggle }: FiltersPanelProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    }
    next.delete("page");
    const query = next.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  };

  const csv = (key: string): string[] => searchParams.get(key)?.split(",").filter(Boolean) ?? [];
  const toggleCsv = (key: string, value: string) => {
    const current = csv(key);
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    update({ [key]: next.join(",") });
  };

  return (
    <div className={cn("flex flex-col gap-6 transition-opacity", pending && "opacity-60")}>
      <ToggleRow label={strings.inStockOnly} checked={searchParams.get("in_stock") === "true"} onChange={(on) => update({ in_stock: on ? "true" : null })} />
      {!hideDiscountToggle && (
        <ToggleRow label={strings.hasDiscount} checked={searchParams.get("has_discount") === "true"} onChange={(on) => update({ has_discount: on ? "true" : null })} />
      )}
      <FilterGroup title={`${strings.price} (تومان)`}>
        <PriceRangeForm
          key={`${searchParams.get("min_price")}-${searchParams.get("max_price")}`}
          defaultMin={searchParams.get("min_price") ?? ""}
          defaultMax={searchParams.get("max_price") ?? ""}
          onApply={(min, max) => update({ min_price: min, max_price: max })}
        />
      </FilterGroup>
      {facets.brands.length > 0 && (
        <FilterGroup title={strings.brand}>
          {facets.brands.map((brand) => (
            <CheckRow key={brand.id} label={brand.name} count={brand.count} checked={csv("brand").includes(brand.slug)} onChange={() => toggleCsv("brand", brand.slug)} />
          ))}
        </FilterGroup>
      )}
      {facets.attributes.map((attribute) => (
        <FilterGroup key={attribute.slug} title={attribute.unit ? `${attribute.name} (${attribute.unit})` : attribute.name}>
          {attribute.kind === "boolean" && (
            <ToggleRow label={attribute.name} checked={searchParams.get(`attr.${attribute.slug}`) === "true"} onChange={(on) => update({ [`attr.${attribute.slug}`]: on ? "true" : null })} />
          )}
          {(attribute.kind === "choice" || attribute.kind === "text") &&
            attribute.options?.map((option) => (
              <CheckRow key={option.value} label={option.value} count={option.count} checked={csv(`attr.${attribute.slug}`).includes(option.value)} onChange={() => toggleCsv(`attr.${attribute.slug}`, option.value)} />
            ))}
          {attribute.kind === "number" && (
            <PriceRangeForm
              key={`${searchParams.get(`attr.${attribute.slug}.min`)}-${searchParams.get(`attr.${attribute.slug}.max`)}`}
              defaultMin={searchParams.get(`attr.${attribute.slug}.min`) ?? ""}
              defaultMax={searchParams.get(`attr.${attribute.slug}.max`) ?? ""}
              onApply={(min, max) => update({ [`attr.${attribute.slug}.min`]: min, [`attr.${attribute.slug}.max`]: max })}
            />
          )}
        </FilterGroup>
      ))}
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-bold">{title}</h3>
      {children}
    </section>
  );
}

function CheckRow({ label, count, checked, onChange }: { label: string; count: number; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={onChange} className="size-4 accent-primary" />
      <span className="flex-1">{label}</span>
      <span className="text-xs text-fg-muted">{formatNumber(count)}</span>
    </label>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between text-sm">
      <span>{label}</span>
      <span className="relative inline-flex h-6 w-11 items-center">
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="transition-smooth absolute inset-0 rounded-full bg-surface-sunken peer-checked:bg-primary" />
        <span className="transition-smooth absolute start-0.5 size-5 rounded-full bg-surface-raised shadow-card peer-checked:translate-x-[-1.25rem]" />
      </span>
    </label>
  );
}
