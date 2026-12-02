import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import { ProductCard } from "@/features/catalog/components/product-card";
import type { ProductListItem } from "@/features/catalog/schemas";
import type { ArticleNode } from "@/features/articles/schemas";
import { nodeText, slugifyHeading } from "@/features/articles/lib/tree";

type ElementNode = Extract<ArticleNode, { type: "element" }>;

interface Context {
  products: Map<string, ProductListItem>;
  headingIds: Map<ElementNode, string>;
}

const tagClasses: Record<string, string> = {
  h2: "mt-8 mb-3 text-xl font-black scroll-mt-24",
  h3: "mt-6 mb-2 text-lg font-bold scroll-mt-24",
  h4: "mt-4 mb-2 font-bold scroll-mt-24",
  p: "my-4 leading-8 text-fg",
  ul: "my-4 list-disc ps-6 leading-8",
  ol: "my-4 list-decimal ps-6 leading-8",
  blockquote: "my-4 border-s-4 border-primary bg-primary-soft p-4 rounded-e-xl",
  code: "rounded bg-surface-sunken px-1.5 py-0.5 text-sm",
  pre: "my-4 overflow-x-auto rounded-xl bg-surface-sunken p-4 text-sm",
  a: "text-primary-ink underline underline-offset-4",
  hr: "my-8 border-border",
  th: "border border-border bg-surface-sunken p-2 text-start",
  td: "border border-border p-2",
  figure: "my-6",
  figcaption: "mt-2 text-center text-sm text-fg-muted",
  small: "text-sm text-fg-muted",
};

const calloutTones: Record<string, string> = {
  info: "border-primary bg-primary-soft",
  warning: "border-warning bg-warning/15",
  success: "border-success bg-success/15",
};

const inlineTags = new Set(["strong", "em", "b", "i", "u", "small", "span", "code", "li", "div", "section", "thead", "tbody", "tr"]);

function renderChildren(nodes: ArticleNode[], context: Context): ReactNode[] {
  return nodes.map((node, index) => renderNode(node, context, index));
}

function renderNode(node: ArticleNode, context: Context, key: number): ReactNode {
  if (node.type === "text") return node.value;
  const children = renderChildren(node.children, context);
  const { props } = node;
  const id = typeof props.id === "string" ? props.id : undefined;

  switch (node.tag) {
    case "h2":
    case "h3":
    case "h4": {
      const Heading = node.tag;
      return <Heading key={key} id={context.headingIds.get(node)} className={tagClasses[node.tag]}>{children}</Heading>;
    }
    case "br":
      return <br key={key} />;
    case "hr":
      return <hr key={key} className={tagClasses.hr} />;
    case "img":
      return (
        <Image
          key={key}
          src={String(props.src)}
          alt={String(props.alt ?? "")}
          width={Number(props.width ?? 960)}
          height={Number(props.height ?? 540)}
          unoptimized
          loading="lazy"
          className="my-4 h-auto w-full rounded-card"
        />
      );
    case "a": {
      const href = String(props.href);
      const internal = href.startsWith("/") || href.startsWith("#");
      return internal ? (
        <Link key={key} href={href} id={id} className={tagClasses.a}>{children}</Link>
      ) : (
        <a key={key} href={href} id={id} rel="noopener noreferrer nofollow" target="_blank" className={tagClasses.a}>{children}</a>
      );
    }
    case "table":
      return (
        <div key={key} className="my-4 overflow-x-auto">
          <table className="w-full border-collapse text-sm">{children}</table>
        </div>
      );
    case "Callout":
      return (
        <aside key={key} className={cn("my-4 rounded-card border-s-4 p-4", calloutTones[String(props.type ?? "info")])}>
          {children}
        </aside>
      );
    case "FaqItem":
      return (
        <details key={key} className="my-2 rounded-xl border border-border bg-surface-raised p-4">
          <summary className="cursor-pointer font-medium">{String(props.question)}</summary>
          <div className="mt-2 text-fg-muted">{children}</div>
        </details>
      );
    case "ProductCard": {
      const product = context.products.get(String(props.slug));
      return product ? (
        <div key={key} className="my-4 max-w-56">
          <ProductCard product={product} />
        </div>
      ) : null;
    }
    default: {
      if (!(node.tag in tagClasses) && !inlineTags.has(node.tag) && node.tag !== "p" && node.tag !== "ul" && node.tag !== "ol") return <>{children}</>;
      const Tag = node.tag as "p";
      return <Tag key={key} id={id} className={tagClasses[node.tag]}>{children}</Tag>;
    }
  }
}

function indexHeadings(nodes: ArticleNode[], ids: Map<ElementNode, string>, seen: Map<string, number>): void {
  for (const node of nodes) {
    if (node.type !== "element") continue;
    if (node.tag === "h2" || node.tag === "h3" || node.tag === "h4") {
      const base = typeof node.props.id === "string" ? node.props.id : slugifyHeading(nodeText(node)) || "section";
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      ids.set(node, count === 0 ? base : `${base}-${count + 1}`);
    }
    indexHeadings(node.children, ids, seen);
  }
}

interface ArticleRendererProps {
  content: ArticleNode[];
  products: ProductListItem[];
}

/** Renders the validated JSON tree with whitelisted components only. Nothing from the source is executed. */
export function ArticleRenderer({ content, products }: ArticleRendererProps) {
  const headingIds = new Map<ElementNode, string>();
  indexHeadings(content, headingIds, new Map());
  const context: Context = { products: new Map(products.map((p) => [p.slug, p])), headingIds };
  return <div className="max-w-3xl">{renderChildren(content, context)}</div>;
}
