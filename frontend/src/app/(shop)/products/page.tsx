import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { getCategoryTree } from "@/features/catalog/api";
import { RootCategoryTiles } from "@/features/catalog/components/root-category-tiles";
import { ProductListing } from "@/features/catalog/components/product-listing";
import { hasActiveFilters, pickListingParams, type RawSearchParams } from "@/features/catalog/lib/listing-params";
import { publicEnv } from "@/lib/env/public";
import { ogCard } from "@/lib/og/cards";
import { listingMetadata, listingPage } from "@/lib/seo";
import { strings } from "@/lib/strings";

interface PageProps {
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = pickListingParams(await searchParams);
  return listingMetadata(
    "خرید آنلاین لوازم خانگی",
    `همه‌ی محصولات ${publicEnv.NEXT_PUBLIC_SITE_NAME}: لوازم خانگی و لوازم آشپزخانه با فیلتر برند، قیمت و ویژگی‌ها.`,
    "/products",
    ogCard("products"),
    hasActiveFilters(params),
    listingPage(params.page),
  );
}

/** All products: category chips + filter sidebar, sorting, grid and pagination. */
export default async function ProductsPage({ searchParams }: PageProps) {
  const [categories, raw] = await Promise.all([getCategoryTree(), searchParams]);
  const params = pickListingParams(raw);
  const header = (
    <div className="flex flex-col gap-3">
      <Breadcrumbs items={[{ name: strings.products, href: "/products" }]} structuredData />
      <h1 className="text-xl font-black">{strings.products}</h1>
      <RootCategoryTiles categories={categories} activeSlug={params.category} basePath="/products" />
    </div>
  );
  return (
    <ProductListing
      basePath="/products"
      fixedParams={{}}
      params={params}
      header={header}
    />
  );
}
