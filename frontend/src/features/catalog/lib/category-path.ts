import type { CategoryNode } from "@/features/catalog/schemas";

/** Return the chain of categories from the root down to the node with `slug`, or null. */
export function findCategoryPath(nodes: CategoryNode[], slug: string): CategoryNode[] | null {
  for (const node of nodes) {
    if (node.slug === slug) return [node];
    const nested = findCategoryPath(node.children, slug);
    if (nested) return [node, ...nested];
  }
  return null;
}
