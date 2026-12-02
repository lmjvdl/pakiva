import { SectionHeader } from "@/components/ui/section-header";
import { Slider } from "@/components/ui/slider";
import { BrandChip } from "@/features/catalog/components/brand-chip";
import type { BrandMini } from "@/features/catalog/schemas";
import { strings } from "@/lib/strings";

export function BrandsSection({ brands }: { brands: BrandMini[] }) {
  if (brands.length === 0) return null;
  return (
    <section className="defer-render">
      <SectionHeader title={strings.brands} />
      <Slider slideClassName="w-auto" autoplayMs={3000}>
        {brands.map((brand) => (
          <BrandChip key={brand.id} brand={brand} />
        ))}
      </Slider>
    </section>
  );
}
