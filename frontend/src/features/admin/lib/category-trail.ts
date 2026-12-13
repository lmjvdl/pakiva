export interface TrailNode {
  id: number;
  name: string;
  children: TrailNode[];
}

/** Names from the root down to the node with `id` (inclusive); empty when it is not in the tree. */
export function categoryTrail(tree: TrailNode[], id: number): string[] {
  for (const node of tree) {
    if (node.id === id) return [node.name];
    const below = categoryTrail(node.children, id);
    if (below.length > 0) return [node.name, ...below];
  }
  return [];
}
