import { getProduct } from "@/features/catalog/api";
import { ogImageResponse } from "@/lib/og/respond";
import { routeSlug } from "@/lib/route-slug";

/** Share picture of a product: its first photo on the brand frame. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const slug = await routeSlug(params);
  return ogImageResponse(async () => {
    const product = await getProduct(slug);
    return product.images[0]?.image ?? product.cover;
  }, "frame-product", "products");
}
