import Link from "next/link";

import { EnamadSeal } from "@/features/layout/footer/enamad-seal";
import type { EnamadBadge } from "@/features/layout/footer/footer-data";

/** Gateways that offer credit and installments; the marks have different proportions. */
const INSTALLMENT_GATEWAYS = [
  { name: "دیجی‌پی", logo: "/brand/digipay.svg", width: 78, height: 20, className: "h-4 w-auto" },
  { name: "سلام‌پی", logo: "/brand/salampay.svg", width: 92, height: 40, className: "h-7 w-auto" },
] as const;

/** Trust seal and the gateways that sell on installments, as plain marks. */
export function FooterMarks({ enamad, badge }: { enamad: string | undefined; badge: EnamadBadge | null }) {
  return (
    <section aria-label="نمادهای اعتماد و پرداخت" className="flex items-center gap-4 lg:flex-col lg:justify-center lg:gap-2 lg:border-s lg:border-border lg:ps-8">
      {badge ? <EnamadSeal badge={badge} /> : enamad && <a href={enamad} target="_blank" rel="noopener noreferrer" className="text-xs hover:text-primary-ink">نماد اعتماد الکترونیکی</a>}
      <Link href="/payment-methods" className="transition-smooth flex flex-col gap-1 text-xs text-fg-muted hover:text-primary-ink lg:items-center">
        <span>خرید اقساطی با</span>
        <span className="flex h-8 items-center gap-3 rounded-lg bg-on-scrim px-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {INSTALLMENT_GATEWAYS.map(({ name, logo, width, height, className }) => <img key={name} src={logo} alt={name} width={width} height={height} className={className} />)}
        </span>
      </Link>
    </section>
  );
}
