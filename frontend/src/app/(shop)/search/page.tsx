import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ProductListing } from "@/features/catalog/components/product-listing";
import { pickListingParams, type RawSearchParams } from "@/features/catalog/lib/listing-params";

interface PageProps {
  searchParams: Promise<RawSearchParams>;
}

export const metadata: Metadata = {
  title: "جستجوی محصولات",
  robots: { index: false, follow: true },
};

export default async function SearchPage({ searchParams }: PageProps) {
  const params = pickListingParams(await searchParams);
  const header = (
    <div className="flex flex-col gap-3">
      <Breadcrumbs items={[{ name: "جستجو", href: "/search" }]} />
      <h1 className="text-xl font-black">{params.search ? `نتایج جستجو برای «${params.search}»` : "همه محصولات"}</h1>
    </div>
  );
  return <ProductListing basePath="/search" fixedParams={{}} params={params} header={header} />;
}
