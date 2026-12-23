import "server-only";
import { z } from "zod";

import { apiGet } from "@/lib/api/server";
import { serverEnv } from "@/lib/env/server";
import {
  brandSchema,
  categoryNodeSchema,
  facetsSchema,
  paginatedSchema,
  productDetailSchema,
  productListItemSchema,
  type ProductDetail,
} from "@/features/catalog/schemas";

export const getCategoryTree = () => apiGet("/catalog/categories/", z.array(categoryNodeSchema), { tags: ["categories"] });

export const getBrands = () => apiGet("/catalog/brands/", z.array(brandSchema), { tags: ["brands"] });

export const getAmazingOffers = () =>
  apiGet("/catalog/products/amazing/", z.array(productListItemSchema), { tags: ["products"] });

export const getBestSellers = () =>
  apiGet("/catalog/products/best-sellers/", z.array(productListItemSchema), { tags: ["products"] });

export const getProducts = (query: Record<string, string | number | undefined>) =>
  apiGet("/catalog/products/", paginatedSchema(productListItemSchema), {
    query: { page_size: serverEnv.PRODUCTS_PAGE_SIZE, ...query },
    tags: ["products"],
  });

const RELATED_LIMIT = 8;

/** Same-category products topped up with same-brand ones when the category is sparse; available products come first. */
export async function getRelatedProducts(product: ProductDetail) {
  const exclude = (items: z.infer<typeof productListItemSchema>[]) => items.filter((p) => p.id !== product.id);
  const sameCategory = exclude((await getProducts({ category: product.category.slug, page_size: RELATED_LIMIT + 1 })).results);
  if (sameCategory.length >= RELATED_LIMIT) return sameCategory.slice(0, RELATED_LIMIT);
  const taken = new Set(sameCategory.map((p) => p.id));
  const sameBrand = !product.brand ? [] : exclude((await getProducts({ brand: product.brand.slug, page_size: RELATED_LIMIT + 1 })).results).filter((p) => !taken.has(p.id));
  const related = [...sameCategory, ...sameBrand];
  return [...related.filter((p) => p.in_stock), ...related.filter((p) => !p.in_stock)].slice(0, RELATED_LIMIT);
}

export const getProduct = (slug: string) =>
  apiGet(`/catalog/products/${encodeURIComponent(slug)}/`, productDetailSchema, { tags: ["products"] });

export const getFacets = (query: Record<string, string | undefined>) =>
  apiGet("/catalog/facets/", facetsSchema, { query, tags: ["products"] });

export const getHomeSections = () =>
  apiGet(
    "/content/home-sections/",
    z.array(z.object({ id: z.number(), title: z.string(), category_slug: z.string(), products: z.array(productListItemSchema) })),
    { tags: ["home-sections", "products"] },
  );

export const getBanners = () =>
  apiGet(
    "/content/banners/",
    z.array(z.object({ id: z.number(), title: z.string(), subtitle: z.string(), image: z.string().nullable(), href: z.string(), tone: z.enum(["primary", "accent"]) })),
    { tags: ["banners"] },
  );
