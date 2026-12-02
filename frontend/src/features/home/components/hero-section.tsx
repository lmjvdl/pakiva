import { HeroPromoTiles } from "@/features/home/components/hero-promo-tiles";
import { HeroSlider } from "@/features/home/components/hero-slider";
import type { HeroSlide } from "@/features/home/hero-slides";

/** Home hero: main slider plus promo tiles. */
export function HeroSection({ slides }: { slides: HeroSlide[] }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-4">
      <HeroSlider slides={slides} />
      <HeroPromoTiles />
    </div>
  );
}
