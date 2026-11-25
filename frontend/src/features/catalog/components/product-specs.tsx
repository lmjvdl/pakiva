import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { ProductDetail } from "@/features/catalog/schemas";

function displayValue(value: ProductDetail["attributes"][number]["value"], unit: string): string {
  if (typeof value === "boolean") return value ? "دارد" : "ندارد";
  if (typeof value === "number") return `${formatNumber(value)} ${unit}`.trim();
  return value ?? "-";
}

/** Specifications table. */
export function ProductSpecs({ attributes }: { attributes: ProductDetail["attributes"] }) {
  if (attributes.length === 0) return null;
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold">{strings.specs}</h2>
      <dl className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface-raised">
        {attributes.map((attribute) => (
          <div key={attribute.slug} className="grid grid-cols-[8rem_1fr] gap-3 p-3 text-sm">
            <dt className="text-fg-muted">{attribute.name}</dt>
            <dd>{displayValue(attribute.value, attribute.unit)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
