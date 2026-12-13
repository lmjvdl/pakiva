import { ShieldCheck } from "lucide-react";
import Link from "next/link";

import { publicEnv } from "@/lib/env/public";
import type { CategoryNode, ProductListItem } from "@/features/catalog/schemas";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { BackToTop } from "@/features/layout/footer/back-to-top";
import { FooterBrand } from "@/features/layout/footer/footer-brand";
import { FooterColumn } from "@/features/layout/footer/footer-column";
import { buildFooterColumns, legalLinks, parseEnamadUrl } from "@/features/layout/footer/footer-data";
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
    <footer className="mt-16 border-t border-border bg-surface-raised">
      <div className="page-container flex flex-col gap-10 pt-10 pb-28 lg:pt-14 lg:pb-8">
        <FooterTrust />
        <div className="grid gap-8 lg:grid-cols-[1.4fr_3fr] lg:gap-16">
          <FooterBrand />
          <nav aria-label="پیوندهای فروشگاه" className="grid border-t border-border md:grid-cols-4 md:gap-8 md:border-0">
            {columns.map((column) => <FooterColumn key={column.id} column={column} />)}
          </nav>
        </div>
        <nav aria-label="قوانین و مقررات" className="border-t border-border pt-6">
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-fg-muted lg:justify-start">
            {legalLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-smooth inline-flex min-h-9 items-center hover:text-primary-ink">{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col items-center justify-between gap-4 text-xs text-fg-muted sm:flex-row">
          <p>© {yearFormat.format(new Date())} {publicEnv.NEXT_PUBLIC_SITE_NAME} — تمامی حقوق محفوظ است.</p>
          <div className="flex items-center gap-3">
            {badge ? (
              <a href={badge.href} target="_blank" rel="noopener" referrerPolicy="origin" aria-label="نماد اعتماد الکترونیکی" className="transition-smooth rounded-2xl border border-border bg-surface p-1.5 hover:border-primary">
                {/* The seal is served and verified by enamad.ir, so it must load from there unchanged. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={badge.image} alt="نماد اعتماد الکترونیکی" referrerPolicy="origin" width={64} height={72} loading="lazy" className="h-[72px] w-auto" />
              </a>
            ) : (
              enamad && (
                <a href={enamad} target="_blank" rel="noopener noreferrer" className="transition-smooth flex items-center gap-1.5 rounded-full border border-border px-3 py-2 hover:border-primary hover:text-primary-ink">
                  <ShieldCheck className="size-4" />
                  نماد اعتماد الکترونیکی
                </a>
              )
            )}
            <div className="lg:hidden">
              <ThemeToggle />
            </div>
            <BackToTop />
          </div>
        </div>
      </div>
    </footer>
  );
}
