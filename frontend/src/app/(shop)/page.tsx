import type { Metadata } from "next";

import { JsonLd } from "@/components/ui/json-ld";
import { getBanners, getCategoryTree } from "@/features/catalog/api";
import { StreamedSections } from "@/features/home/components/streamed-sections";
import { CategoriesSection } from "@/features/home/components/categories-section";
import { SupportSection } from "@/features/home/components/support-section";
import { HeroSection } from "@/features/home/components/hero-section";
import { defaultHeroSlides } from "@/features/home/hero-slides";
import { publicEnv } from "@/lib/env/public";
import { ogCard } from "@/lib/og/cards";
import { socialMetadata } from "@/lib/og/metadata";
import { navigationJsonLd, pageAlternates, siteJsonLd } from "@/lib/seo";

const title = `${publicEnv.NEXT_PUBLIC_SITE_NAME} | فروشگاه لوازم خانگی`;
const description = `${publicEnv.NEXT_PUBLIC_SITE_NAME}؛ فروشگاه اینترنتی لوازم خانگی و لوازم آشپزخانه با بهترین قیمت و ارسال سریع.`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: pageAlternates("/"),
  ...socialMetadata({ title, description, path: "/", image: ogCard("default") }),
};

export default async function HomePage() {
  const [categories, banners] = await Promise.all([getCategoryTree(), getBanners()]);
  return (
    <div className="flex flex-col gap-8">
      {siteJsonLd().map((data, index) => (
        <JsonLd key={index} data={data} />
      ))}
      <JsonLd data={navigationJsonLd(categories)} />
      <h1 className="sr-only">{publicEnv.NEXT_PUBLIC_SITE_NAME} | فروشگاه لوازم خانگی</h1>
      <HeroSection slides={banners.length > 0 ? banners : defaultHeroSlides} />
      <CategoriesSection categories={categories} />
      <StreamedSections />
      <SupportSection />
    </div>
  );
}
