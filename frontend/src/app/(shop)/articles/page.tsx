import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Pagination } from "@/components/ui/pagination";
import { getArticles } from "@/features/articles/api";
import { ArticleCard } from "@/features/articles/components/article-card";
import { pickListingParams, type RawSearchParams } from "@/features/catalog/lib/listing-params";
import { orNotFound } from "@/lib/api/not-found";
import { serverEnv } from "@/lib/env/server";
import { ogCard } from "@/lib/og/cards";
import { listingMetadata, listingPage } from "@/lib/seo";
import { strings } from "@/lib/strings";

interface PageProps {
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { page } = pickListingParams(await searchParams);
  return listingMetadata(
    "مقالات و راهنمای خرید لوازم خانگی",
    "مقالات آموزشی، راهنمای خرید و نکات کاربردی درباره لوازم خانگی و آشپزخانه.",
    "/articles",
    ogCard("articles"),
    false,
    listingPage(page),
  );
}

export default async function ArticlesPage({ searchParams }: PageProps) {
  const params = pickListingParams(await searchParams);
  const articles = await orNotFound(getArticles({ page: params.page }));
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.articles, href: "/articles" }]} structuredData />
      <h1 className="text-xl font-black">{strings.articles}</h1>
      {articles.results.length === 0 ? (
        <p className="text-fg-muted">{strings.noArticles}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {articles.results.map((article) => <ArticleCard key={article.slug} article={article} />)}
        </div>
      )}
      <Pagination page={page} totalPages={Math.ceil(articles.count / serverEnv.PRODUCTS_PAGE_SIZE)} basePath="/articles" params={{}} />
    </div>
  );
}
