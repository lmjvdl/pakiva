import type { Metadata } from "next";

import { JsonLd } from "@/components/ui/json-ld";
import { getAmazingOffers, getBanners, getBestSellers, getBrands, getCategoryTree } from "@/features/catalog/api";
import { getArticles } from "@/features/articles/api";
import { ArticlesSection } from "@/features/home/components/articles-section";
import { AmazingSection } from "@/features/home/components/amazing-section";
import { BestSellersSection } from "@/features/home/components/best-sellers-section";
import { BrandsSection } from "@/features/home/components/brands-section";
import { CategoriesSection } from "@/features/home/components/categories-section";
import { SupportSection } from "@/features/home/components/support-section";
import { HeroSection } from "@/features/home/components/hero-section";
import { defaultHeroSlides } from "@/features/home/hero-slides";
import { publicEnv } from "@/lib/env/public";
import { pageAlternates, siteJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: `${publicEnv.NEXT_PUBLIC_SITE_NAME} | خرید آنلاین لوازم خانگی و لوازم جانبی دیجیتال` },
  description: `${publicEnv.NEXT_PUBLIC_SITE_NAME}؛ فروشگاه اینترنتی لوازم خانگی، لوازم آشپزخانه و لوازم جانبی دیجیتال با بهترین قیمت و ارسال سریع.`,
  alternates: pageAlternates("/"),
};

export default async function HomePage() {
  const [categories, brands, amazing, bestSellers, articles, banners] = await Promise.all([
    getCategoryTree(),
    getBrands(),
    getAmazingOffers(),
    getBestSellers(),
    getArticles({ page_size: 4 }),
    getBanners(),
  ]);
  return (
    <div className="flex flex-col gap-8">
      {siteJsonLd().map((data, index) => (
        <JsonLd key={index} data={data} />
      ))}
      <h1 className="sr-only">{publicEnv.NEXT_PUBLIC_SITE_NAME} | فروشگاه لوازم خانگی و لوازم جانبی دیجیتال</h1>
      <HeroSection slides={banners.length > 0 ? banners : defaultHeroSlides} />
      <CategoriesSection categories={categories} />
      <AmazingSection products={amazing} />
      <BrandsSection brands={brands} />
      <BestSellersSection products={bestSellers} />
      <ArticlesSection articles={articles.results} />
      <SupportSection />
    </div>
  );
}
