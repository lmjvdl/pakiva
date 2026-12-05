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
