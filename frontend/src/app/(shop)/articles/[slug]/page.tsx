import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { JsonLd } from "@/components/ui/json-ld";
import { MediaImage } from "@/components/ui/media-image";
import { ApiError } from "@/lib/api/server";
import { getArticle } from "@/features/articles/api";
import { ArticleRenderer } from "@/features/articles/components/article-renderer";
import { TableOfContents } from "@/features/articles/components/table-of-contents";
import { collectFaqs, collectHeadings, collectProductSlugs } from "@/features/articles/lib/tree";
import { getComments } from "@/features/comments/api";
import { CommentsSection } from "@/features/comments/components/comments-section";
import { getProducts } from "@/features/catalog/api";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { formatDateTime, formatNumber } from "@/lib/format";
import { articleOgImage, ogCard } from "@/lib/og/cards";
import { socialMetadata } from "@/lib/og/metadata";
import { routeSlug } from "@/lib/route-slug";
import { articleJsonLd, faqJsonLd, pageAlternates } from "@/lib/seo";
import { strings } from "@/lib/strings";

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function loadArticle(slug: string) {
  try {
    return await getArticle(slug);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const slug = await routeSlug(params);
  const article = await loadArticle(slug);
  if (!article) return {};
  const title = article.meta_title || article.title;
  const description = article.meta_description || article.excerpt;
  return {
    title,
    description,
    keywords: article.tags,
    alternates: pageAlternates(`/articles/${slug}`),
    ...socialMetadata({
      title,
      description,
      path: `/articles/${slug}`,
      image: article.cover ? articleOgImage(slug) : ogCard("articles"),
      article: { publishedTime: article.published_at ?? undefined, modifiedTime: article.updated_at },
    }),
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const slug = await routeSlug(params);
  const article = await loadArticle(slug);
  if (!article) notFound();

  const embedded = collectProductSlugs(article.content);
  const relatedSlugs = article.related_product_slugs.filter((s) => !embedded.includes(s));
  const allSlugs = [...embedded, ...relatedSlugs];
  const products = allSlugs.length ? (await getProducts({ slugs: allSlugs.join(","), page_size: 50 })).results : [];
  const related = products.filter((p) => relatedSlugs.includes(p.slug));
  const comments = await getComments(slug).catch(() => null);
  const faqs = collectFaqs(article.content);
  const crumbs = [{ name: strings.articles, href: "/articles" }, { name: article.title, href: `/articles/${slug}` }];

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-4">
      <JsonLd data={articleJsonLd(article)} />
      {faqs.length > 0 && <JsonLd data={faqJsonLd(faqs)} />}
      <Breadcrumbs items={crumbs} structuredData />
      <h1 className="text-2xl leading-10 font-black">{article.title}</h1>
      <p className="text-xs text-fg-muted">
        {article.published_at && <time dateTime={article.published_at}>{formatDateTime(article.published_at)}</time>} · {formatNumber(article.reading_minutes)} دقیقه مطالعه
      </p>
      {article.cover && (
        <div className="relative aspect-[16/9] overflow-hidden rounded-card bg-surface-sunken">
          <MediaImage src={article.cover} alt={article.cover_alt || article.title} sizes="(min-width: 768px) 768px, 100vw" fit="contain" priority />
        </div>
      )}
      <TableOfContents headings={collectHeadings(article.content)} />
      <ArticleRenderer content={article.content} products={products} />
      {related.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">{strings.relatedProducts}</h2>
          <ProductGrid products={related} />
        </section>
      )}
      {comments && <CommentsSection slug={slug} initial={comments} />}
    </article>
  );
}
