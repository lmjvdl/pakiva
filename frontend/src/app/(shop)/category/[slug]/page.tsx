import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { JsonLd } from "@/components/ui/json-ld";
import { getCategoryTree } from "@/features/catalog/api";
import { CategoryTile } from "@/features/catalog/components/category-tile";
import { ProductListing } from "@/features/catalog/components/product-listing";
import { findCategoryPath } from "@/features/catalog/lib/category-path";
import { hasActiveFilters, pickListingParams, type RawSearchParams } from "@/features/catalog/lib/listing-params";
import { publicEnv } from "@/lib/env/public";
import { breadcrumbJsonLd, listingMetadata } from "@/lib/seo";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const path = findCategoryPath(await getCategoryTree(), slug);
  const category = path?.at(-1);
  if (!category) return {};
  const filtered = hasActiveFilters(pickListingParams(await searchParams));
  return listingMetadata(
    `خرید ${category.name}`,
    `خرید آنلاین ${category.name} با بهترین قیمت از ${publicEnv.NEXT_PUBLIC_SITE_NAME}؛ مقایسه، فیلتر و ارسال سریع.`,
    `/category/${slug}`,
    filtered,
  );
}

export default async function CategoryPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const trail = findCategoryPath(await getCategoryTree(), slug);
  const category = trail?.at(-1);
  if (!trail || !category) notFound();

  const crumbs = trail.map((node) => ({ name: node.name, href: `/category/${node.slug}` }));
  const header = (
    <div className="flex flex-col gap-3">
      <JsonLd data={breadcrumbJsonLd(crumbs.map((c) => ({ name: c.name, path: c.href })))} />
      <Breadcrumbs items={crumbs} />
      <h1 className="text-xl font-black">{category.name}</h1>
      {category.children.length > 0 && (
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 xl:grid-cols-8">
          {category.children.map((child) => (
            <CategoryTile key={child.id} category={child} />
          ))}
        </div>
      )}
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
