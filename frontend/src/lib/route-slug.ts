/** The slug of a dynamic route, decoded: Next.js passes non-ASCII (Persian) path segments percent-encoded. */
export async function routeSlug(params: Promise<{ slug: string }>): Promise<string> {
  const { slug } = await params;
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}
