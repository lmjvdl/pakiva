import type { Metadata } from "next";

import { formatNumber, tomanToRial } from "@/lib/format";
import { publicEnv } from "@/lib/env/public";
import { mediaUrl } from "@/lib/media";
import { socialMetadata } from "@/lib/og/metadata";
import type { ArticleDetail } from "@/features/articles/schemas";
import type { FaqEntry } from "@/features/articles/lib/tree";
import type { ProductDetail } from "@/features/catalog/schemas";

/** canonical + hreflang (single-language site: fa-IR and x-default point to the same URL). */
export const pageAlternates = (path: string): NonNullable<Metadata["alternates"]> => ({
  canonical: path,
  languages: { "fa-IR": path, "x-default": path },
});

export const absoluteUrl = (path: string): string => new URL(path, publicEnv.NEXT_PUBLIC_SITE_URL).toString();

/** Optional contact/sameAs fields, included only when configured. */
function organizationContact(): Record<string, unknown> {
  const { NEXT_PUBLIC_CONTACT_EMAIL: email, NEXT_PUBLIC_CONTACT_ADDRESS: address, NEXT_PUBLIC_CONTACT_POSTAL_CODE: postalCode } = publicEnv;
  const phones = [publicEnv.NEXT_PUBLIC_CONTACT_LANDLINE, publicEnv.NEXT_PUBLIC_CONTACT_PHONE, publicEnv.NEXT_PUBLIC_CONTACT_PHONE_SECONDARY].filter(Boolean);
  const sameAs = [publicEnv.NEXT_PUBLIC_SOCIAL_INSTAGRAM, publicEnv.NEXT_PUBLIC_SOCIAL_TELEGRAM, publicEnv.NEXT_PUBLIC_SOCIAL_LINKEDIN].filter(Boolean);
  return {
    ...(phones.length > 0 || email ? { contactPoint: { "@type": "ContactPoint", contactType: "customer service", availableLanguage: "fa", ...(phones.length > 0 ? { telephone: phones.length === 1 ? phones[0] : phones } : {}), ...(email ? { email } : {}) } } : {}),
    ...(address ? { address: { "@type": "PostalAddress", streetAddress: address, addressCountry: "IR", ...(postalCode ? { postalCode } : {}) } } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

/** Organization + WebSite JSON-LD for the home page. */
export function siteJsonLd(): Record<string, unknown>[] {
  const name = publicEnv.NEXT_PUBLIC_SITE_NAME;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name,
      url: absoluteUrl("/"),
      logo: absoluteUrl("/brand/logo-1024.png"),
      ...organizationContact(),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name,
      url: absoluteUrl("/"),
      inLanguage: "fa-IR",
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl("/search")}?search={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

/** Main navigation as `SiteNavigationElement`s: a clear hint to search engines about the site's key sections (sitelinks). */
export function navigationJsonLd(categories: { name: string; slug: string }[]): Record<string, unknown> {
  const sections = [
    { name: "همه‌ی محصولات", path: "/products" },
    { name: "پیشنهادهای شگفت‌انگیز", path: "/amazing" },
    ...categories.slice(0, 8).map((category) => ({ name: category.name, path: `/category/${category.slug}` })),
    { name: "مقالات", path: "/articles" },
  ];
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: sections.map((section, index) => ({
      "@type": "SiteNavigationElement",
      position: index + 1,
      name: section.name,
      url: absoluteUrl(section.path),
    })),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

interface ProductRatingData {
  average: number;
  count: number;
  reviews: { author_name: string; rating: number; title: string; body: string; created_at: string }[];
}

/** schema.org rating fields; only emitted when real approved reviews exist (search engines penalise empty/fake markup). */
export function ratingJsonLd(rating: ProductRatingData | null | undefined): Record<string, unknown> {
  if (!rating || rating.count === 0) return {};
  return {
    aggregateRating: { "@type": "AggregateRating", ratingValue: rating.average, reviewCount: rating.count, bestRating: 5, worstRating: 1 },
    review: rating.reviews.map((review) => ({
      "@type": "Review",
      author: { "@type": "Person", name: review.author_name },
      datePublished: review.created_at,
      reviewRating: { "@type": "Rating", ratingValue: review.rating, bestRating: 5, worstRating: 1 },
      ...(review.title ? { name: review.title } : {}),
      ...(review.body ? { reviewBody: review.body } : {}),
    })),
  };
}

/** schema.org return policy of an offer: a finite window for returnable products, "not permitted" otherwise. Omitted when returns are off. */
export function returnPolicyJsonLd(product: Pick<ProductDetail, "is_returnable">, policy: { is_enabled: boolean; window_days: number } | null | undefined): Record<string, unknown> {
  if (!policy?.is_enabled) return {};
  const base = { "@type": "MerchantReturnPolicy", applicableCountry: "IR" };
  if (!product.is_returnable) return { hasMerchantReturnPolicy: { ...base, returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted" } };
  return {
    hasMerchantReturnPolicy: {
      ...base, returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: policy.window_days,
      returnMethod: "https://schema.org/ReturnByMail", returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
    },
  };
}

export function productJsonLd(
  product: ProductDetail,
  rating?: ProductRatingData | null,
  returnPolicy?: { is_enabled: boolean; window_days: number } | null,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    sku: product.sku,
    description: product.short_description || product.description.slice(0, 300),
    image: product.images.map((i) => mediaUrl(i.image)).filter(Boolean),
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand.name } } : {}),
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/product/${product.slug}`),
      priceCurrency: "IRR",
      price: tomanToRial(product.final_price),
      availability: product.in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      ...(product.discount_ends_at ? { priceValidUntil: product.discount_ends_at } : {}),
      ...returnPolicyJsonLd(product, returnPolicy),
    },
    ...ratingJsonLd(rating),
  };
}

/** Current listing page from the raw `page` query value (1 for missing or invalid values). */
export function listingPage(raw: string | undefined): number {
  const page = Number(raw);
  return Number.isInteger(page) && page > 1 ? page : 1;
}

/**
 * Metadata for listings. Every page of an unfiltered listing is indexable and canonical to itself
 * (`?page=N`, with "صفحه N" in the title so titles stay unique); sorting is ignored. Filtered views are
 * noindex and canonical to the base listing URL. `image` is the share picture (see lib/og/cards).
 */
export function listingMetadata(title: string, description: string, path: string, image: string, filtered = false, page = 1): Metadata {
  const canonical = !filtered && page > 1 ? `${path}?page=${page}` : path;
  const pageTitle = !filtered && page > 1 ? `${title} - صفحه ${formatNumber(page)}` : title;
  return {
    title: pageTitle,
    description,
    alternates: pageAlternates(canonical),
    robots: filtered ? { index: false, follow: true } : undefined,
    ...socialMetadata({ title: pageTitle, description, path: canonical, image }),
  };
}

export function articleJsonLd(article: ArticleDetail): Record<string, unknown> {
  const image = mediaUrl(article.cover);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.meta_description || article.excerpt,
    inLanguage: "fa-IR",
    ...(image ? { image: [image] } : {}),
    datePublished: article.published_at,
    dateModified: article.updated_at,
    keywords: article.tags.join(", "),
    mainEntityOfPage: absoluteUrl(`/articles/${article.slug}`),
    author: { "@type": "Organization", name: publicEnv.NEXT_PUBLIC_SITE_NAME },
    publisher: {
      "@type": "Organization",
      name: publicEnv.NEXT_PUBLIC_SITE_NAME,
      logo: { "@type": "ImageObject", url: absoluteUrl("/brand/logo-1024.png") },
    },
  };
}

export function faqJsonLd(faqs: FaqEntry[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}
