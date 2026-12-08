import { ArrowLeft, ShoppingBag } from "lucide-react";
import Link from "next/link";

import { strings } from "@/lib/strings";

/** Primary home call-to-action: a solid, high-contrast entry to the full product listing. */
export function HeroProductsCta() {
  return (
    <Link
      href="/products"
      className="transition-smooth group relative flex min-h-20 items-center gap-4 overflow-hidden rounded-card bg-primary p-4 text-primary-fg shadow-card hover:-translate-y-0.5 active:scale-[0.98] lg:min-h-44 lg:flex-col lg:items-start lg:justify-between lg:p-5"
    >
      <span aria-hidden className="absolute -start-10 -bottom-12 size-36 rounded-full bg-primary-fg opacity-10" />
      <span className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-fg text-primary">
        <ShoppingBag className="size-6" aria-hidden />
      </span>
      <span className="relative flex min-w-0 flex-1 flex-col gap-0.5 lg:w-full lg:flex-none">
        <span className="text-lg font-black lg:text-xl">{strings.shopAllProducts}</span>
        <span className="text-xs opacity-90 lg:text-sm">{strings.shopAllProductsHint}</span>
      </span>
      <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-fg text-primary lg:absolute lg:end-5 lg:top-5">
        <ArrowLeft className="transition-smooth size-5 group-hover:-translate-x-1" aria-hidden />
      </span>
    </Link>
  );
}
