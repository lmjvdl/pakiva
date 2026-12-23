import Link from "next/link";

import { publicEnv } from "@/lib/env/public";
import type { CategoryNode, ProductListItem } from "@/features/catalog/schemas";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { BackToTop } from "@/features/layout/footer/back-to-top";
import { FooterBrand } from "@/features/layout/footer/footer-brand";
import { FooterColumn } from "@/features/layout/footer/footer-column";
import { buildFooterColumns, legalLinks, parseEnamadUrl } from "@/features/layout/footer/footer-data";
import { FooterBadges } from "@/features/layout/footer/footer-badges";
import { FooterTrust } from "@/features/layout/footer/footer-trust";

const yearFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", timeZone: "Asia/Tehran" });

interface FooterProps {
  categories: CategoryNode[];
  bestSellers: ProductListItem[];
}

/** Site footer: value props, brand/contact, category/best-seller/service links, legal bar. */
export function Footer({ categories, bestSellers }: FooterProps) {
  const columns = buildFooterColumns(categories, bestSellers);
  const enamad = publicEnv.NEXT_PUBLIC_ENAMAD_URL;
  const badge = parseEnamadUrl(enamad);
  return (
    <footer className="mt-12 border-t border-border bg-surface-raised">
      <div className="page-container flex flex-col gap-8 pt-8 pb-28 lg:gap-6 lg:pt-8 lg:pb-5">
        <FooterTrust />
        <div className="grid gap-8 lg:grid-cols-[1.4fr_3fr] lg:gap-12">
          <FooterBrand />
          <nav aria-label="پیوندهای فروشگاه" className="grid border-t border-border md:grid-cols-4 md:gap-8 md:border-0">
            {columns.map((column) => <FooterColumn key={column.id} column={column} />)}
          </nav>
        </div>
        <FooterBadges enamad={enamad} badge={badge} />
        <div className="flex flex-col gap-4 border-t border-border pt-4 lg:flex-row-reverse lg:items-center lg:justify-between">
        <nav aria-label="قوانین و مقررات">
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-fg-muted lg:justify-start">
            {legalLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-smooth inline-flex min-h-9 items-center hover:text-primary-ink">{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col items-center justify-between gap-4 text-xs text-fg-muted sm:flex-row lg:flex-row-reverse lg:justify-end">
          <p>© {yearFormat.format(new Date())} {publicEnv.NEXT_PUBLIC_SITE_NAME} — تمامی حقوق محفوظ است.</p>
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <ThemeToggle />
            </div>
            <BackToTop />
          </div>
        </div>
        </div>
      </div>
    </footer>
  );
}
