import { CreditCard } from "lucide-react";
import Image from "next/image";

import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";
import type { PaymentGatewayOption } from "@/features/checkout/schemas";

/** Bundled logos for gateways whose image was not uploaded in the admin. */
const BUNDLED_LOGOS: Record<string, string> = {
  digipay: "/brand/digipay.svg",
  salampay: "/brand/salampay.svg",
  zarinpal: "/brand/zarinpal.svg",
  zibal: "/brand/zibal.svg",
  sadad: "/brand/sadad.svg",
};

const TILES = {
  default: "h-12 w-16 rounded-xl border border-border bg-surface",
  /** Beside a gateway's name in a line of text. */
  mini: "h-7 w-9 rounded-lg bg-on-scrim [&>img]:p-0.5",
} as const;

/** Logo of a payment method on a small tile; a card glyph when there is no image at all. */
export function GatewayLogo({ gateway, tile = "default" }: { gateway: Pick<PaymentGatewayOption, "icon" | "kind">; tile?: keyof typeof TILES }) {
  const src = mediaUrl(gateway.icon) ?? BUNDLED_LOGOS[gateway.kind];
  return (
    <span className={cn("relative flex shrink-0 items-center justify-center overflow-hidden", TILES[tile])}>
      {src ? <Image src={src} alt="" fill sizes="64px" unoptimized className="object-contain p-1.5" /> : <CreditCard aria-hidden className="size-6 text-fg-muted" strokeWidth={1.5} />}
    </span>
  );
}
