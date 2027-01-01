export interface TrailNode {
  id: number;
  name: string;
  children: TrailNode[];
}

/** Nodes from the root down to the one with `id` (inclusive); empty when it is not in the tree. */
export function categoryBranch<Node extends { id: number; children: Node[] }>(tree: Node[], id: number): Node[] {
  for (const node of tree) {
    if (node.id === id) return [node];
    const below = categoryBranch(node.children, id);
    if (below.length > 0) return [node, ...below];
  }
  return [];
}

/** Names from the root down to the node with `id` (inclusive); empty when it is not in the tree. */
export const categoryTrail = (tree: TrailNode[], id: number): string[] => categoryBranch(tree, id).map((node) => node.name);
