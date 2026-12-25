"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useCan } from "@/features/admin/lib/access-context";
import { pagePermission } from "@/features/admin/lib/navigation";

/** Renders a panel page only for staff who may open its section, however they reached the address. */
export function AccessGate({ children }: { children: ReactNode }) {
  const can = useCan();
  if (can(pagePermission(usePathname()))) return children;
  return (
    <section className="mx-auto grid max-w-md justify-items-center gap-3 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-surface-sunken text-fg-muted"><Lock className="size-6" aria-hidden /></span>
      <h1 className="text-lg font-black">به این بخش دسترسی ندارید</h1>
      <p className="text-sm text-fg-muted">اگر برای کارتان به آن نیاز دارید، از مدیر فروشگاه بخواهید دسترسی را به نقش شما اضافه کند.</p>
      <Link href="/admin" className="text-sm font-medium text-primary-ink">بازگشت به داشبورد</Link>
    </section>
  );
}
