import type { ArticleNode } from "@/features/articles/schemas";

export interface Heading {
  id: string;
  text: string;
  level: 2 | 3 | 4;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

/** Plain text of a node subtree. */
export function nodeText(node: ArticleNode): string {
  if (node.type === "text") return node.value;
  return node.children.map(nodeText).join(" ").replace(/\s+/g, " ").trim();
}

/** URL-safe (Unicode-aware) anchor id from heading text. */
export function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-");
}

function walk(nodes: ArticleNode[], visit: (node: Extract<ArticleNode, { type: "element" }>) => void): void {
  for (const node of nodes) {
    if (node.type !== "element") continue;
    visit(node);
    walk(node.children, visit);
  }
}

/** Headings (h2–h4) with stable, de-duplicated ids. */
export function collectHeadings(nodes: ArticleNode[]): Heading[] {
  const seen = new Map<string, number>();
  const headings: Heading[] = [];
  walk(nodes, (node) => {
    const level = { h2: 2, h3: 3, h4: 4 }[node.tag as "h2" | "h3" | "h4"] as Heading["level"] | undefined;
    if (!level) return;
    const text = nodeText(node);
    const base = typeof node.props.id === "string" ? node.props.id : slugifyHeading(text) || "section";
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    headings.push({ id: count === 0 ? base : `${base}-${count + 1}`, text, level });
  });
  return headings;
}

/** Product slugs referenced by <ProductCard slug="..." />. */
export function collectProductSlugs(nodes: ArticleNode[]): string[] {
  const slugs = new Set<string>();
  walk(nodes, (node) => {
    if (node.tag === "ProductCard" && typeof node.props.slug === "string") slugs.add(node.props.slug);
  });
  return [...slugs];
}

export function collectFaqs(nodes: ArticleNode[]): FaqEntry[] {
  const faqs: FaqEntry[] = [];
  walk(nodes, (node) => {
    if (node.tag === "FaqItem" && typeof node.props.question === "string") {
      faqs.push({ question: node.props.question, answer: nodeText(node) });
    }
  });
  return faqs;
}
