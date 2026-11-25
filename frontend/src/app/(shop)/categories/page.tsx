import type { Metadata } from "next";

import { pageAlternates } from "@/lib/seo";

import { getBrands, getCategoryTree } from "@/features/catalog/api";
import { DrawerNav } from "@/features/layout/drawer-nav";
import { strings } from "@/lib/strings";

export const metadata: Metadata = {
  title: "دسته‌بندی کالاها",
  alternates: pageAlternates("/categories"),
};

export default async function CategoriesPage() {
  const [categories, brands] = await Promise.all([getCategoryTree(), getBrands()]);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-black">{strings.categories}</h1>
      <DrawerNav categories={categories} brands={brands} />
    </div>
  );
}
