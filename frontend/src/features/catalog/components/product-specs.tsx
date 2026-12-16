import { strings } from "@/lib/strings";
import { specValue } from "@/features/catalog/lib/spec-value";
import type { ProductDetail } from "@/features/catalog/schemas";

/** Specifications table: two columns on wide screens so the rows stay short. */
export function ProductSpecs({ attributes }: { attributes: ProductDetail["attributes"] }) {
  if (attributes.length === 0) return null;
  return (
    <section id="specs" className="scroll-mt-32">
      <h2 className="mb-2 text-base font-bold">{strings.specs}</h2>
      <dl className="grid overflow-hidden rounded-card border border-border bg-surface-raised lg:grid-cols-2">
        {attributes.map((attribute) => (
          <div key={attribute.slug} className="grid grid-cols-[8rem_1fr] gap-3 border-b border-border px-3 py-2 text-xs lg:grid-cols-[10rem_1fr]">
            <dt className="text-fg-muted">{attribute.name}</dt>
            <dd className="font-medium">{specValue(attribute.value, attribute.unit)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
