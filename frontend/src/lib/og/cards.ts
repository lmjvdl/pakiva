import type { CategoryNode } from "@/features/catalog/schemas";

import categoryCards from "./category-cards.json";

/** Fixed cards rendered by `npm run og` into public/og. */
export type OgCard =
  | "default" | "products" | "amazing" | "categories" | "brands" | "articles" | "contact" | "shipping"
  | "payment-methods" | "return-policy" | "privacy" | "terms" | "feedback" | "surveys";

export const OG_SIZE = { width: 1200, height: 630 } as const;

const withCard = new Set<string>(categoryCards);

export const ogCard = (card: OgCard): string => `/og/${card}.jpg`;

/** Card of the deepest category in the chain that has one, so a new subcategory shows its parent's card. */
export function categoryOgCard(path: Pick<CategoryNode, "slug">[]): string {
  const match = path.findLast((category) => withCard.has(category.slug));
  return match ? `/og/category/${match.slug}.jpg` : ogCard("products");
}

export const productOgImage = (slug: string): string => `/og/product/${encodeURIComponent(slug)}`;

export const articleOgImage = (slug: string): string => `/og/article/${encodeURIComponent(slug)}`;
