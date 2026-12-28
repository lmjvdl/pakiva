import { getArticle } from "@/features/articles/api";
import { ogImageResponse } from "@/lib/og/respond";
import { routeSlug } from "@/lib/route-slug";

/** Share picture of an article: its cover on the brand frame. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const slug = await routeSlug(params);
  return ogImageResponse(async () => {
    return (await getArticle(slug)).cover;
  }, "frame-article", "articles");
}
