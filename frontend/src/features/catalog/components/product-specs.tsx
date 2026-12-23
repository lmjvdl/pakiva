import { strings } from "@/lib/strings";
import { specValue } from "@/features/catalog/lib/spec-value";
import type { ProductDetail } from "@/features/catalog/schemas";

/** Specifications table. */
export function ProductSpecs({ attributes }: { attributes: ProductDetail["attributes"] }) {
  if (attributes.length === 0) return null;
  return (
    <section id="specs" className="scroll-mt-32">
      <h2 className="mb-3 text-lg font-bold">{strings.specs}</h2>
      <dl className="grid overflow-hidden rounded-card border border-border bg-surface-raised">
        {attributes.map((attribute) => (
          <div key={attribute.slug} className="grid grid-cols-[8rem_1fr] gap-3 border-b border-border last:border-b-0 px-3 py-2.5 text-sm lg:grid-cols-[10rem_1fr]">
            <dt className="text-fg-muted">{attribute.name}</dt>
            <dd className="font-medium">{specValue(attribute.value, attribute.unit)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
