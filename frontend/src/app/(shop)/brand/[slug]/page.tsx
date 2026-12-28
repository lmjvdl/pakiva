import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { getBrands } from "@/features/catalog/api";
import { ProductListing } from "@/features/catalog/components/product-listing";
import { hasActiveFilters, pickListingParams, type RawSearchParams } from "@/features/catalog/lib/listing-params";
import { ogCard } from "@/lib/og/cards";
import { routeSlug } from "@/lib/route-slug";
import { listingMetadata, listingPage } from "@/lib/seo";
import { strings } from "@/lib/strings";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}

async function findBrand(slug: string) {
  return (await getBrands()).find((brand) => brand.slug === slug);
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const slug = await routeSlug(params);
  const brand = await findBrand(slug);
  if (!brand) return {};
  const listing = pickListingParams(await searchParams);
  return listingMetadata(
    brand.meta_title || `خرید محصولات ${brand.name}`,
    brand.meta_description || `خرید آنلاین محصولات ${brand.name} با بهترین قیمت.`,
    `/brand/${slug}`,
    ogCard("brands"),
    hasActiveFilters(listing),
    listingPage(listing.page),
  );
}

export default async function BrandPage({ params, searchParams }: PageProps) {
  const slug = await routeSlug(params);
  const brand = await findBrand(slug);
  if (!brand) notFound();
  const header = (
    <div className="flex flex-col gap-3">
      <Breadcrumbs items={[{ name: strings.products, href: "/products" }, { name: brand.name, href: `/brand/${slug}` }]} structuredData />
      <h1 className="text-xl font-black">{brand.name}</h1>
      {brand.description && <p className="text-sm text-fg-muted">{brand.description}</p>}
    </div>
  );
  return (
    <ProductListing basePath={`/brand/${slug}`} fixedParams={{ brand: slug }} params={pickListingParams(await searchParams)} header={header} />
  );
}
