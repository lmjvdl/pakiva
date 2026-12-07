import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { JsonLd } from "@/components/ui/json-ld";
import { TrackEvent } from "@/features/analytics/components/track-event";
import { ANALYTICS_CURRENCY } from "@/lib/analytics/events";
import { productItem } from "@/lib/analytics/items";
import { ApiError } from "@/lib/api/server";
import { getProduct, getProducts } from "@/features/catalog/api";
import { ProductBuyBox } from "@/features/catalog/components/product-buy-box";
import { ProductHighlights } from "@/features/catalog/components/product-highlights";
import { ProductGallery } from "@/features/catalog/components/product-gallery";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { ProductSpecs } from "@/features/catalog/components/product-specs";
import { absoluteUrl, pageAlternates, productJsonLd } from "@/lib/seo";
import { mediaUrl } from "@/lib/media";
import { strings } from "@/lib/strings";

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function loadProduct(slug: string) {
  try {
    return await getProduct(slug);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) return {};
  const title = product.meta_title || `خرید ${product.title}`;
  const description =
    product.meta_description || product.short_description || `خرید ${product.title} از برند ${product.brand.name} با بهترین قیمت.`;
  const image = mediaUrl(product.images[0]?.image ?? product.cover);
  return {
    title,
    description,
    alternates: pageAlternates(`/product/${slug}`),
    other: {
      "product:price:amount": String(product.final_price),
      "product:price:currency": "IRR",
      "product:availability": product.in_stock ? "instock" : "oos",
    },
    openGraph: { type: "website", title, description, url: absoluteUrl(`/product/${slug}`), images: image ? [image] : undefined },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) notFound();

  const related = (await getProducts({ category: product.category.slug, page_size: 9 })).results.filter((p) => p.id !== product.id).slice(0, 8);
  const crumbs = [
    ...product.breadcrumbs.map((c) => ({ name: c.name, href: `/category/${c.slug}` })),
    { name: product.title, href: `/product/${slug}` },
  ];

  return (
    <article className="flex flex-col gap-8">
      <JsonLd data={productJsonLd(product)} />
      <TrackEvent event={{ name: "view_item", params: { currency: ANALYTICS_CURRENCY, value: product.final_price, items: [productItem(product)] } }} />
      <Breadcrumbs items={[{ name: strings.categories, href: "/categories" }, ...crumbs]} structuredData />
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-12 lg:items-start lg:gap-8">
        <div className="md:sticky md:top-24 md:self-start lg:col-span-5">
          <ProductGallery images={product.images} title={product.title} />
        </div>
        <div className="flex flex-col gap-5 lg:col-span-4">
          <div className="flex flex-col gap-2">
            <Link href={`/brand/${product.brand.slug}`} className="w-fit rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary-ink">
              {product.brand.name}
            </Link>
            <h1 className="text-xl leading-9 font-black lg:text-2xl lg:leading-10">{product.title}</h1>
          </div>
          {product.short_description && <p className="text-sm leading-7 text-fg-muted">{product.short_description}</p>}
          <ProductHighlights attributes={product.attributes} />
        </div>
        <div className="md:col-span-2 lg:col-span-3">
          <ProductBuyBox product={product} />
        </div>
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)] lg:gap-10">
        <ProductSpecs attributes={product.attributes} />
        {product.description && (
          <section id="description" className="scroll-mt-32">
            <h2 className="mb-4 text-lg font-bold">{strings.description}</h2>
            <p className="max-w-4xl leading-8 whitespace-pre-line text-fg-muted">{product.description}</p>
          </section>
        )}
      </div>
      {related.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">{strings.related}</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </article>
  );
}
