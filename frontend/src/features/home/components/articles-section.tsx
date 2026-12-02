import { SectionHeader } from "@/components/ui/section-header";
import { ArticleCard } from "@/features/articles/components/article-card";
import type { ArticleListItem } from "@/features/articles/schemas";
import { strings } from "@/lib/strings";

export function ArticlesSection({ articles }: { articles: ArticleListItem[] }) {
  if (articles.length === 0) return null;
  return (
    <section className="defer-render">
      <SectionHeader title={strings.articles} href="/articles" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5">
        {articles.map((article) => <ArticleCard key={article.slug} article={article} />)}
      </div>
    </section>
  );
}
