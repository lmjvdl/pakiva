import { Clock } from "lucide-react";
import Link from "next/link";

import { MediaImage } from "@/components/ui/media-image";
import { formatDateTime, formatNumber } from "@/lib/format";
import type { ArticleListItem } from "@/features/articles/schemas";

export function ArticleCard({ article }: { article: ArticleListItem }) {
  return (
    <Link
      href={`/articles/${article.slug}`}
      className="transition-smooth group flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface-raised hover:-translate-y-1 hover:shadow-card"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-surface-sunken">
        <MediaImage src={article.cover} alt={article.cover_alt || article.title} sizes="(min-width: 1024px) 320px, 90vw" fit="contain" className="transition-smooth group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 font-bold leading-7">{article.title}</h3>
        <p className="line-clamp-2 text-sm leading-6 text-fg-muted">{article.excerpt}</p>
        <div className="mt-auto flex items-center justify-between pt-2 text-xs text-fg-muted">
          {article.published_at && <time dateTime={article.published_at}>{formatDateTime(article.published_at).split("،")[0]}</time>}
          <span className="flex items-center gap-1"><Clock className="size-3" />{formatNumber(article.reading_minutes)} دقیقه</span>
        </div>
      </div>
    </Link>
  );
}
