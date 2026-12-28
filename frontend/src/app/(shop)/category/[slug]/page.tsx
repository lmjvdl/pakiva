import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { getCategoryTree } from "@/features/catalog/api";
import { SubcategoryChips } from "@/features/catalog/components/subcategory-chips";
import { ProductListing } from "@/features/catalog/components/product-listing";
import { findCategoryPath } from "@/features/catalog/lib/category-path";
import { hasActiveFilters, pickListingParams, type RawSearchParams } from "@/features/catalog/lib/listing-params";
import { publicEnv } from "@/lib/env/public";
import { categoryOgCard } from "@/lib/og/cards";
import { routeSlug } from "@/lib/route-slug";
import { listingMetadata, listingPage } from "@/lib/seo";
import { strings } from "@/lib/strings";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const slug = await routeSlug(params);
  const path = findCategoryPath(await getCategoryTree(), slug);
  const category = path?.at(-1);
  if (!category) return {};
  const listing = pickListingParams(await searchParams);
  return listingMetadata(
    `خرید ${category.name}`,
    `خرید آنلاین ${category.name} با بهترین قیمت از ${publicEnv.NEXT_PUBLIC_SITE_NAME}؛ مقایسه، فیلتر و ارسال سریع.`,
    `/category/${slug}`,
    categoryOgCard(path ?? []),
    hasActiveFilters(listing),
    listingPage(listing.page),
  );
}

export default async function CategoryPage({ params, searchParams }: PageProps) {
  const slug = await routeSlug(params);
  const trail = findCategoryPath(await getCategoryTree(), slug);
  const category = trail?.at(-1);
  if (!trail || !category) notFound();

  const crumbs = trail.map((node) => ({ name: node.name, href: `/category/${node.slug}` }));
  const header = (
    <div className="flex flex-col gap-3">
      <Breadcrumbs items={[{ name: strings.categories, href: "/categories" }, ...crumbs]} structuredData />
      <h1 className="text-xl font-black">{category.name}</h1>
      <SubcategoryChips categories={category.children} />
    </div>
  );
  return (
    <ProductListing
      basePath={`/category/${slug}`}
      fixedParams={{ category: slug }}
      params={pickListingParams(await searchParams)}
      header={header}
    />
  );
}
