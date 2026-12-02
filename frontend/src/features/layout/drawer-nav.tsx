"use client";

import Link from "next/link";
import { useState } from "react";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";
import { CategoryTree } from "@/features/layout/category-tree";
import type { BrandMini, CategoryNode } from "@/features/catalog/schemas";

interface DrawerNavProps {
  categories: CategoryNode[];
  brands: BrandMini[];
  onNavigate?: () => void;
}

type Tab = "category" | "brand";

/** Tabbed navigation: browse by product type or by brand. */
export function DrawerNav({ categories, brands, onNavigate }: DrawerNavProps) {
  const [tab, setTab] = useState<Tab>("category");
  const tabs: { id: Tab; label: string }[] = [
    { id: "category", label: strings.byCategory },
    { id: "brand", label: strings.byBrand },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-xl bg-surface-sunken p-1">
        {tabs.map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              "transition-smooth rounded-lg py-2 text-sm font-medium",
              tab === item.id ? "bg-surface-raised shadow-card" : "text-fg-muted",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {tab === "category" ? (
        <CategoryTree nodes={categories} onNavigate={onNavigate} />
      ) : (
        <ul className="flex flex-col gap-0.5">
          {brands.map((brand) => (
            <li key={brand.id}>
              <Link
                href={`/brand/${brand.slug}`}
                onClick={onNavigate}
                className="transition-smooth flex items-center gap-2.5 rounded-xl p-2 text-sm hover:bg-surface-sunken"
              >
                <span className="relative size-7 shrink-0 overflow-hidden rounded-lg">
                  <MediaImage src={brand.icon} alt="" sizes="28px" fit="contain" />
                </span>
                {brand.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
