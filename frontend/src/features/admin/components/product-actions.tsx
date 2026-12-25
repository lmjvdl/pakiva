"use client";

import { Copy, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ConfirmButton } from "@/features/admin/components/ui/confirm-button";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { str } from "@/features/admin/lib/row";
import { cn } from "@/lib/cn";

const ICON_BUTTON = "transition-smooth grid size-11 shrink-0 place-items-center rounded-xl disabled:opacity-40";
const productPath = (row: Row) => `catalog/products/${str(row, "id")}/`;

/** One tap makes a hidden copy of the product and opens it for editing. */
export function DuplicateProductButton({ row, disabled = false, compact = false }: { row: Row; disabled?: boolean; compact?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const duplicate = async () => {
    setBusy(true);
    const result = await adminAction("POST", `${productPath(row)}duplicate/`);
    if (result.ok) router.push(`/admin/products/${str(result.data, "id")}`);
    else setBusy(false);
  };
  const Icon = busy ? Loader2 : Copy;
  return (
    <button
      type="button" disabled={disabled || busy} onClick={() => void duplicate()}
      title={disabled ? "اول تغییرات را ذخیره کنید." : "کپی محصول"} aria-label={`کپی ${str(row, "title")}`}
      className={cn(ICON_BUTTON, "text-primary-ink hover:bg-primary-soft", !compact && "border border-border")}
    >
      <Icon aria-hidden className={cn("size-4", busy && "animate-spin")} />
    </button>
  );
}

/** Brings a deleted product back to the list. */
export function RestoreProductButton({ row, onRestored }: { row: Row; onRestored: () => void }) {
  const [busy, setBusy] = useState(false);
  const restore = async () => {
    setBusy(true);
    const result = await adminAction("POST", `${productPath(row)}restore/`);
    setBusy(false);
    if (result.ok) onRestored();
  };
  return (
    <button
      type="button" disabled={busy} onClick={() => void restore()} title="بازگردانی محصول" aria-label={`بازگردانی ${str(row, "title")}`}
      className={cn(ICON_BUTTON, "text-primary-ink hover:bg-primary-soft")}
    >
      <RotateCcw aria-hidden className="size-4" />
    </button>
  );
}

/** Soft-deletes a product after a confirmation; the backend refuses (and says where) when it was ever bought or sold. */
export function DeleteProductButton({ row, onDeleted, compact = false }: { row: Row; onDeleted: () => void; compact?: boolean }) {
  const remove = async () => {
    const result = await adminAction("DELETE", productPath(row));
    if (result.ok) onDeleted();
  };
  return (
    <ConfirmButton
      label={<><Trash2 aria-hidden className="size-4" /><span className="sr-only">{`حذف ${str(row, "title")}`}</span></>}
      title="حذف محصول"
      message={`«${str(row, "title")}» از سایت، فهرست محصولات و انبار برداشته می‌شود و از «حذف‌شده‌ها» قابل بازگردانی است. محصولی که سابقه‌ی خرید یا فروش دارد حذف نمی‌شود.`}
      onConfirm={remove}
      className={cn(ICON_BUTTON, "text-danger hover:bg-danger/10", !compact && "border border-border")}
    />
  );
}
