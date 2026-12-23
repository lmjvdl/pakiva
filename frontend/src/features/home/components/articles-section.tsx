import { SectionHeader } from "@/components/ui/section-header";
import { ArticleCard } from "@/features/articles/components/article-card";
import type { ArticleListItem } from "@/features/articles/schemas";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";

/** One or two articles are laid out as wide cards so they fill the row. */
const MAX_WIDE = 2;

export function ArticlesSection({ articles }: { articles: ArticleListItem[] }) {
  if (articles.length === 0) return null;
  const short = articles.length <= MAX_WIDE;
  return (
    <section className="defer-render">
      <SectionHeader title={strings.articles} href="/articles" />
      <div className={cn("grid gap-3", short ? articles.length > 1 && "lg:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-4")}>
        {articles.map((article) => <ArticleCard key={article.slug} article={article} wide={short} />)}
      </div>
    </section>
  );
}
