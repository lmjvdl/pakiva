import { Phone } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import { toPersianDigits } from "@/lib/format";
import { telHref } from "@/features/layout/footer/footer-data";

interface PhoneLinkProps {
  phone: string;
  className?: string;
  /** Replaces the default phone glyph (e.g. a boxed icon). */
  icon?: ReactNode;
}

/** Tap-to-call number, always laid out left-to-right and aligned to the left edge. */
export function PhoneLink({ phone, className, icon }: PhoneLinkProps) {
  return (
    <a href={telHref(phone)} dir="ltr" className={cn("flex items-center justify-start gap-2 text-left", className)}>
      {icon ?? <Phone aria-hidden className="size-4 shrink-0" />}
      <span className="min-w-0 break-all">{toPersianDigits(phone)}</span>
    </a>
  );
}
