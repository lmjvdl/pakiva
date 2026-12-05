"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import type { CategoryNode } from "@/features/catalog/schemas";

interface CategoryTreeProps {
  nodes: CategoryNode[];
  onNavigate?: () => void;
}

/** Nested, collapsible category navigation of any depth. */
export function CategoryTree({ nodes, onNavigate }: CategoryTreeProps) {
  return (
    <ul className="flex flex-col gap-0.5">
      {nodes.map((node) => (
        <CategoryItem key={node.id} node={node} onNavigate={onNavigate} />
      ))}
    </ul>
  );
}

function CategoryItem({ node, onNavigate }: { node: CategoryNode; onNavigate?: () => void }) {
  const [open, setOpen] = useState(false);
  const hasChildren = node.children.length > 0;
  return (
    <li>
      <div className="transition-smooth flex items-center rounded-xl hover:bg-surface-sunken">
        <Link href={`/category/${node.slug}`} onClick={onNavigate} className="flex flex-1 items-center gap-2.5 py-2 ps-2 text-sm">
          {node.depth === 0 && (
            <span className="relative size-7 shrink-0 overflow-hidden rounded-lg">
              <MediaImage src={node.icon} alt="" sizes="96px" quality={95} />
            </span>
          )}
          <span>{node.name}</span>
        </Link>
        {hasChildren && (
          <button
            type="button"
            aria-label={node.name}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="p-2 text-fg-muted"
          >
            <ChevronDown className={cn("transition-smooth size-4", open && "rotate-180")} />
          </button>
        )}
      </div>
      {hasChildren && (
        <div className={cn("transition-smooth grid", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
          <div className="overflow-hidden">
            <div className="ms-4 border-s border-border ps-2">
              <CategoryTree nodes={node.children} onNavigate={onNavigate} />
            </div>
          </div>
        </div>
      )}
    </li>
  );
}
