import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { JsonLd } from "@/components/ui/json-ld";
import { Price } from "@/components/ui/price";
import { ApiError } from "@/lib/api/server";
import { getProduct, getProducts } from "@/features/catalog/api";
import { AddToCart } from "@/features/cart/components/add-to-cart";
import { ProductGallery } from "@/features/catalog/components/product-gallery";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { ProductSpecs } from "@/features/catalog/components/product-specs";
import { absoluteUrl, breadcrumbJsonLd, pageAlternates, productJsonLd } from "@/lib/seo";
import { formatRial } from "@/lib/format";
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
      <JsonLd data={breadcrumbJsonLd(crumbs.map((c) => ({ name: c.name, path: c.href })))} />
      <Breadcrumbs items={crumbs} />
      <div className="grid gap-6 md:grid-cols-2">
        <ProductGallery images={product.images} title={product.title} />
        <div className="flex flex-col gap-4">
          <Link href={`/brand/${product.brand.slug}`} className="text-sm text-primary">
            {product.brand.name}
          </Link>
          <h1 className="text-xl leading-9 font-black">{product.title}</h1>
          {product.short_description && <p className="text-sm text-fg-muted">{product.short_description}</p>}
          <div className="rounded-card border border-border bg-surface-raised p-4">
            <Price price={product.price} finalPrice={product.final_price} discountPercent={product.discount_percent} size="lg" />
            {product.insurance_cost > 0 && (
              <p className="mt-3 text-sm text-fg-muted">
                {strings.insurance}: {formatRial(product.insurance_cost)}
              </p>
            )}
            <div className="mt-4">
              <AddToCart productId={product.id} inStock={product.in_stock} maxQuantity={product.stock} />
            </div>
          </div>
        </div>
      </div>
      <ProductSpecs attributes={product.attributes} />
      {product.description && (
        <section>
          <h2 className="mb-3 text-lg font-bold">{strings.description}</h2>
          <p className="leading-8 whitespace-pre-line text-fg-muted">{product.description}</p>
        </section>
      )}
      {related.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">{strings.related}</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </article>
  );
}
