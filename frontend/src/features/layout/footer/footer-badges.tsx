import { CreditCard } from "lucide-react";
import Link from "next/link";

import { EnamadSeal } from "@/features/layout/footer/enamad-seal";
import type { EnamadBadge } from "@/features/layout/footer/footer-data";

/** Official seal with a roomy card of its own, so the trust mark is easy to spot. */
function EnamadCard({ badge }: { badge: EnamadBadge }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-3xl border border-border bg-surface p-4 shadow-card">
      <EnamadSeal badge={badge} size="large" />
      <span className="text-xs font-medium text-fg-muted">نماد اعتماد الکترونیکی</span>
    </div>
  );
}

/** Tells shoppers they can pay in installments or on credit through DigiPay. */
function DigipayCard() {
  return (
    <Link href="/payment-methods" className="transition-smooth flex items-center gap-3 rounded-3xl border border-border bg-surface p-4 shadow-card hover:border-primary">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary-ink">
        <CreditCard className="size-6" />
      </span>
      <span className="min-w-0">
        <b className="block text-sm">پرداخت اعتباری و اقساطی</b>
        <span className="mt-0.5 block text-xs leading-5 text-fg-muted">خرید با اعتبار و اقساط از طریق درگاه دیجی‌پی</span>
      </span>
    </Link>
  );
}

/** Trust and payment marks row of the footer. */
export function FooterBadges({ enamad, badge }: { enamad: string | undefined; badge: EnamadBadge | null }) {
  return (
    <section aria-label="نمادهای اعتماد و پرداخت" className="flex flex-col items-stretch justify-center gap-4 sm:flex-row sm:items-center">
      <DigipayCard />
      {badge ? (
        <EnamadCard badge={badge} />
      ) : (
        enamad && (
          <a href={enamad} target="_blank" rel="noopener noreferrer" className="transition-smooth flex items-center justify-center rounded-3xl border border-border bg-surface p-4 text-sm font-medium shadow-card hover:border-primary">
            نماد اعتماد الکترونیکی
          </a>
        )
      )}
    </section>
  );
}
