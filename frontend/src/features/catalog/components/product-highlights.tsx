import { strings } from "@/lib/strings";
import { specValue } from "@/features/catalog/lib/spec-value";
import type { ProductDetail } from "@/features/catalog/schemas";

const HIGHLIGHT_COUNT = 5;

/** The first few attributes as a compact key-spec list beside the gallery (desktop). */
export function ProductHighlights({ attributes }: { attributes: ProductDetail["attributes"] }) {
  const items = attributes.slice(0, HIGHLIGHT_COUNT);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="key-specs" className="hidden flex-col gap-2 lg:flex">
      <h2 id="key-specs" className="text-sm font-bold">{strings.keySpecs}</h2>
      <ul className="flex flex-col gap-1.5">
        {items.map((attribute) => (
          <li key={attribute.slug} className="flex items-center gap-3 rounded-xl bg-surface-sunken px-3 py-1.5 text-xs">
            <span className="text-fg-muted">{attribute.name}</span>
            <span className="ms-auto font-medium">{specValue(attribute.value, attribute.unit)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
