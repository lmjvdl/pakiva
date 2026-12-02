"use client";

import { ChevronRight } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import { strings } from "@/lib/strings";

/** Mobile-only back arrow; hidden on the home page where there is nowhere to go back to. */
export function BackButton() {
  const router = useRouter();
  const pathname = usePathname();
  if (pathname === "/") return null;
  return (
    <button
      type="button"
      aria-label={strings.back}
      onClick={() => router.back()}
      className="transition-smooth flex size-11 shrink-0 items-center justify-center rounded-full bg-glass backdrop-blur-md hover:bg-surface-sunken active:scale-90 lg:hidden"
    >
      <ChevronRight className="size-5" aria-hidden />
    </button>
  );
}
