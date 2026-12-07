import { SectionHeader } from "@/components/ui/section-header";
import { Slider } from "@/components/ui/slider";
import { BrandCard } from "@/features/catalog/components/brand-card";
import type { BrandMini } from "@/features/catalog/schemas";
import { strings } from "@/lib/strings";

/** Home slider only features brands that have a logo; brand pages and the sitemap still list every brand. */
export function BrandsSection({ brands }: { brands: BrandMini[] }) {
  const branded = brands.filter((brand) => brand.icon);
  if (branded.length === 0) return null;
  return (
    <section className="defer-render">
      <SectionHeader title={strings.brands} />
      <Slider slideClassName="w-32 sm:w-40 lg:w-44" autoplayMs={3000}>
        {branded.map((brand) => (
          <BrandCard key={brand.id} brand={brand} />
        ))}
      </Slider>
    </section>
  );
}
