import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { getBrands, getCategoryTree } from "@/features/catalog/api";
import { ProductListing } from "@/features/catalog/components/product-listing";
import { hasActiveFilters, pickListingParams, type RawSearchParams } from "@/features/catalog/lib/listing-params";
import { DrawerNav } from "@/features/layout/drawer-nav";
import { publicEnv } from "@/lib/env/public";
import { listingMetadata } from "@/lib/seo";
import { strings } from "@/lib/strings";

interface PageProps {
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = pickListingParams(await searchParams);
  return listingMetadata(
    "خرید آنلاین محصولات یکبار مصرف و پلاستیکی",
    `همه‌ی محصولات ${publicEnv.NEXT_PUBLIC_SITE_NAME}: لیوان، بشقاب، ظروف غذا، قاشق و چنگال و بسته‌بندی با فیلتر برند، قیمت و ویژگی‌ها.`,
    "/products",
    hasActiveFilters(params),
  );
}

/** All products: category/brand drawer on the right (desktop) + filters, sorting, grid and pagination. */
export default async function ProductsPage({ searchParams }: PageProps) {
  const [categories, brands, raw] = await Promise.all([getCategoryTree(), getBrands(), searchParams]);
  const header = (
    <div className="flex flex-col gap-3">
      <Breadcrumbs items={[{ name: strings.products, href: "/products" }]} structuredData />
      <h1 className="text-xl font-black">{strings.products}</h1>
    </div>
  );
  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      <aside className="hidden lg:block">
        <div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-card border border-border bg-surface-raised p-3">
          <DrawerNav categories={categories} brands={brands} />
        </div>
      </aside>
      <div className="min-w-0">
        <ProductListing
          basePath="/products"
          fixedParams={{}}
          params={pickListingParams(raw)}
          header={header}
          gridClassName="xl:grid-cols-3 2xl:grid-cols-4"
        />
      </div>
    </div>
  );
}
