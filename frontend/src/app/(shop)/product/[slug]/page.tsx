import { ProductDescription } from "@/features/catalog/components/product-description";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { JsonLd } from "@/components/ui/json-ld";
import { TrackEvent } from "@/features/analytics/components/track-event";
import { ANALYTICS_CURRENCY } from "@/lib/analytics/events";
import { productItem } from "@/lib/analytics/items";
import { ApiError } from "@/lib/api/server";
import { tomanToRial } from "@/lib/format";
import { getProduct, getRelatedProducts } from "@/features/catalog/api";
import { ProductAssurances } from "@/features/catalog/components/product-assurances";
import { ProductBuyBox } from "@/features/catalog/components/product-buy-box";
import { ProductGallery } from "@/features/catalog/components/product-gallery";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { ProductSectionNav } from "@/features/catalog/components/product-section-nav";
import { getBuyerPhotos } from "@/features/buyer-photos/api";
import { getReturnPolicy } from "@/features/returns/api";
import { ProductReturnNote } from "@/features/returns/components/product-return-note";
import { getQuestions } from "@/features/qa/api";
import { QuestionsSection } from "@/features/qa/components/questions-section";
import { getRatingSummary, getReviews } from "@/features/reviews/api";
import { ProductRatingLink } from "@/features/reviews/components/product-rating-link";
import { ReviewsSection } from "@/features/reviews/components/reviews-section";
import { ProductSpotlights, isShortRow } from "@/features/catalog/components/product-spotlights";
import { ProductSpecs } from "@/features/catalog/components/product-specs";
import { torobMeta } from "@/features/catalog/lib/torob-meta";
import { ogCard, productOgImage } from "@/lib/og/cards";
import { socialMetadata } from "@/lib/og/metadata";
import { routeSlug } from "@/lib/route-slug";
import { pageAlternates, productJsonLd } from "@/lib/seo";
import { strings } from "@/lib/strings";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ variant?: string | string[] }>;
}

async function loadProduct(slug: string) {
  try {
    return await getProduct(slug);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { variant } = await searchParams;
  const slug = await routeSlug(params);
  const product = await loadProduct(slug);
  if (!product) return {};
  const title = product.meta_title || `خرید ${product.title}`;
  const description =
    product.meta_description || product.short_description || `خرید ${product.title}${product.brand ? ` از برند ${product.brand.name}` : ""} با بهترین قیمت.`;
  const hasPhoto = Boolean(product.images[0]?.image ?? product.cover);
  return {
    title,
    description,
    alternates: pageAlternates(`/product/${slug}`),
    other: {
      ...torobMeta(product, Number(variant)),
      "product:price:amount": String(tomanToRial(product.final_price)),
      "product:price:currency": "IRR",
      "product:availability": product.in_stock ? "instock" : "oos",
    },
    ...socialMetadata({ title, description, path: `/product/${slug}`, image: hasPhoto ? productOgImage(slug) : ogCard("products") }),
  };
}

export default async function ProductPage({ params, searchParams }: PageProps) {
  const { variant } = await searchParams;
  const slug = await routeSlug(params);
  const product = await loadProduct(slug);
  if (!product) notFound();

  const [related, summary, reviews, questions, returnPolicy, buyerPhotos] = await Promise.all([
    getRelatedProducts(product).catch(() => []),
    getRatingSummary(slug).catch(() => null),
    getReviews(slug).catch(() => null),
    getQuestions(slug).catch(() => null),
    getReturnPolicy().catch(() => null),
    getBuyerPhotos(slug).catch(() => null),
  ]);
  const ratingData = summary && reviews ? { average: summary.average, count: summary.count, reviews: reviews.results } : null;
  const crumbs = [
    ...product.breadcrumbs.map((c) => ({ name: c.name, href: `/category/${c.slug}` })),
    { name: product.title, href: `/product/${slug}` },
  ];

  return (
    <article className="flex flex-col gap-5 lg:gap-6">
      <JsonLd data={productJsonLd(product, ratingData, returnPolicy)} />
      <TrackEvent event={{ name: "view_item", params: { currency: ANALYTICS_CURRENCY, value: product.final_price, items: [productItem(product)] } }} />
      <Breadcrumbs items={[{ name: strings.categories, href: "/categories" }, ...crumbs]} structuredData />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,4fr)_minmax(0,6fr)_18rem] xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)_19rem] lg:grid-rows-[auto_1fr] lg:gap-x-6 lg:gap-y-5">
        <div className="md:self-start lg:sticky lg:top-24 lg:row-span-2">
          <ProductGallery slug={slug} images={product.images} buyerPhotos={buyerPhotos?.results ?? []} title={product.title} />
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            {product.brand && <Link href={`/brand/${product.brand.slug}`} className="w-fit rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary-ink">
              {product.brand.name}
            </Link>}
            <h1 className="text-lg leading-8 font-black lg:text-[1.375rem] lg:leading-9">{product.title}</h1>
            {summary && <ProductRatingLink summary={summary} />}
          </div>
          {product.short_description && <p className="text-sm leading-7 text-fg-muted">{product.short_description}</p>}
          <ProductAssurances inStock={product.in_stock} />
        </div>
        <div className="md:col-span-2 lg:col-span-1 lg:row-span-2">
          <ProductBuyBox product={product} requestedVariantId={Number(variant)} returnNote={returnPolicy && <ProductReturnNote enabled={returnPolicy.is_enabled} returnable={product.is_returnable} windowDays={returnPolicy.window_days} />} />
        </div>
        <div className="flex min-w-0 flex-col gap-5 md:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-2">
          <ProductSectionNav hasSpecs={product.attributes.length > 0} hasDescription={Boolean(product.description)} reviewCount={summary?.count ?? null} questionCount={questions ? questions.count : null} />
          <ProductSpecs attributes={product.attributes} />
          {product.description && (
            <section id="description" className="scroll-mt-32">
              <h2 className="mb-3 text-lg font-bold">{strings.description}</h2>
              <div className="rounded-card border border-border bg-surface-raised p-4 lg:px-6 lg:py-5">
                <ProductDescription html={product.description} />
              </div>
            </section>
          )}
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start lg:gap-6">
        {summary && reviews && <ReviewsSection slug={slug} summary={summary} initial={reviews} />}
        {questions && <QuestionsSection slug={slug} initial={questions} />}
      </div>
      {related.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">{strings.related}</h2>
          {isShortRow(related) ? <ProductSpotlights products={related} /> : <ProductGrid products={related} className="lg:grid-cols-5 xl:grid-cols-6" />}
        </section>
      )}
    </article>
  );
}
