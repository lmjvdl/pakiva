/** Storefront cache tags affected by a successful admin mutation on `path` (backend path after /admin/). */
export function tagsForAdminPath(path: string): string[] {
  if (path.startsWith("catalog/categories")) return ["categories", "products"];
  if (path.startsWith("catalog/brands")) return ["brands", "products"];
  if (path.startsWith("catalog/")) return ["products"];
  if (path.startsWith("orders/") || path.startsWith("inventory/") || path.startsWith("payments/gateways")) return ["products"];
  if (path.startsWith("returns/policy") || path.startsWith("returns/reasons")) return ["returns"];
  if (path.startsWith("content/articles")) return ["articles"];
  if (path.startsWith("content/banners")) return ["banners"];
  if (path.startsWith("content/home-sections")) return ["home-sections"];
  if (path.startsWith("content/contact")) return ["contact"];
  if (path.startsWith("community/reviews")) return ["reviews"];
  if (path.startsWith("community/buyer-photos")) return ["buyer-photos"];
  if (path.startsWith("community/questions") || path.startsWith("community/answers")) return ["qa"];
  if (path.startsWith("community/comments")) return ["comments"];
  if (path.startsWith("community/surveys")) return ["surveys"];
  return [];
}
