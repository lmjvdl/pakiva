"use client";

import { Pencil } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/ui/media-image";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/format";
import { Modal } from "@/features/admin/components/ui/modal";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { adminGet, adminList, withQuery, type Row } from "@/features/admin/lib/api";
import { bool, num, str } from "@/features/admin/lib/row";

interface CategoryDetailsProps {
  /** The category to show; null keeps the dialog closed. */
  category: { id: number; name: string; subcategories: number; trail: string[] } | null;
  onClose: () => void;
  onEdit: (id: number) => void;
}

interface Loaded {
  id: number;
  row: Row;
  products: number;
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-sm">{children || <span className="text-fg-muted">—</span>}</dd>
    </div>
  );
}

/** Read-only summary of one category: identity, place in the tree, counts, visibility and SEO text. */
export function CategoryDetails({ category, onClose, onEdit }: CategoryDetailsProps) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const id = category?.id ?? null;

  useEffect(() => {
    if (id === null) return;
    let active = true;
    void Promise.all([adminGet(`catalog/categories/${id}/`), adminList(withQuery("catalog/products/", { category: String(id), page_size: "1" }))]).then(([detail, products]) => {
      if (active && detail.ok) setLoaded({ id, row: detail.data, products: products.ok ? products.data.count : 0 });
    });
    return () => {
      active = false;
    };
  }, [id]);

  const ready = loaded !== null && loaded.id === id ? loaded : null;
  const row = ready?.row ?? {};
  return (
    <Modal open={category !== null} onClose={onClose} title={category ? `جزئیات «${category.name}»` : "جزئیات دسته‌بندی"}>
      {category && !ready && <div role="status" aria-label="در حال بارگذاری" className="flex flex-col gap-3"><Skeleton className="h-16 w-full" /><Skeleton className="h-24 w-full" /></div>}
      {category && ready && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-sunken"><MediaImage src={str(row, "image") || str(row, "icon") || null} alt="" sizes="56px" fit="contain" /></span>
            <div className="min-w-0">
              <p className="font-bold">{str(row, "name")}</p>
              <p dir="ltr" className="text-start font-mono text-xs text-fg-muted">{str(row, "slug")}</p>
            </div>
            <ToneBadge tone={bool(row, "is_active") ? "success" : "neutral"}>{bool(row, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
            <Item label="جایگاه در درخت">{category.trail.join(" ‹ ")}</Item>
            <Item label="سطح">{formatNumber(num(row, "depth") + 1)}</Item>
            <Item label="زیرمجموعه‌ها">{formatNumber(category.subcategories)}</Item>
            <Item label="محصولات (با زیرمجموعه‌ها)">{formatNumber(ready.products)}</Item>
            <Item label="ترتیب نمایش">{formatNumber(num(row, "sort_order"))}</Item>
          </dl>
          <dl className="flex flex-col gap-4">
            <Item label="توضیحات">{str(row, "description")}</Item>
            <Item label="عنوان سئو">{str(row, "meta_title")}</Item>
            <Item label="توضیحات سئو">{str(row, "meta_description")}</Item>
          </dl>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>بستن</Button>
            <Button onClick={() => onEdit(category.id)}><Pencil className="size-4" aria-hidden />ویرایش</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
