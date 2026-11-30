import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import { Zap } from "lucide-react";

import { getCategoryTree } from "@/features/catalog/api";
import { ProductListing } from "@/features/catalog/components/product-listing";
import { RootCategoryChips } from "@/features/catalog/components/root-category-chips";
import { pickListingParams, type RawSearchParams } from "@/features/catalog/lib/listing-params";
import { listingMetadata } from "@/lib/seo";
import { strings } from "@/lib/strings";

interface PageProps {
  searchParams: Promise<RawSearchParams>;
}

export const metadata: Metadata = listingMetadata(
  "پیشنهادهای شگفت‌انگیز",
  "تخفیف‌دارترین لوازم خانگی و لوازم جانبی دیجیتال با قیمت ویژه.",
  "/amazing",
  false,
);

export default async function AmazingPage({ searchParams }: PageProps) {
  const params = pickListingParams(await searchParams);
  const categories = await getCategoryTree();
  const header = (
    <div className="flex flex-col gap-3">
      <Breadcrumbs items={[{ name: strings.amazing, href: "/amazing" }]} structuredData />
      <h1 className="flex items-center gap-2 text-xl font-black">
        <Zap className="size-5 fill-current text-accent" />
        {strings.amazing}
      </h1>
      <RootCategoryChips categories={categories} activeSlug={params.category} basePath="/amazing" />
    </div>
  );
  const { category, ...userParams } = params;
  return (
    <ProductListing
      basePath="/amazing"
      fixedParams={{ has_discount: "true", ...(category ? { category } : {}) }}
      params={userParams}
      header={header}
      hideDiscountToggle
    />
  );
}
