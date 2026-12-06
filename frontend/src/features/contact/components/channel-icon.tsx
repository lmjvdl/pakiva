import { Globe, Mail, MessageSquareText, Phone, Printer, Smartphone, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/cn";
import { BRAND_GLYPHS } from "@/features/contact/components/brand-glyphs";
import type { ChannelKind } from "@/features/contact/lib/channels";

const GENERIC: Partial<Record<ChannelKind, LucideIcon>> = {
  phone: Phone, mobile: Smartphone, fax: Printer, sms: MessageSquareText, email: Mail, website: Globe,
};

/** Icon of one contact channel kind: lucide for generic channels, a brand glyph for messengers and networks. */
export function ChannelIcon({ kind, className }: { kind: ChannelKind; className?: string }) {
  const Generic = GENERIC[kind];
  if (Generic) return <Generic aria-hidden className={cn("size-5", className)} />;
  const glyph = kind in BRAND_GLYPHS ? BRAND_GLYPHS[kind as keyof typeof BRAND_GLYPHS] : null;
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="currentColor" className={cn("size-5", className)}>
      {glyph}
    </svg>
  );
}
