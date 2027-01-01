import Link from "next/link";

import { ThemeToggle } from "@/components/ui/theme-toggle";
import type { CategoryNode, ProductListItem } from "@/features/catalog/schemas";
import { buildFooterColumns, legalLinks, parseEnamadUrl } from "@/features/layout/footer/footer-data";
import { FooterBand } from "@/features/layout/footer/footer-band";
import { FooterMarks } from "@/features/layout/footer/footer-marks";
import { FooterRoofline } from "@/features/layout/footer/footer-roofline";
import { FooterRow } from "@/features/layout/footer/footer-row";
import { publicEnv } from "@/lib/env/public";

const yearFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", timeZone: "Asia/Tehran" });

interface FooterProps {
  categories: CategoryNode[];
  bestSellers: ProductListItem[];
}

/** Low site footer: rooftops over a gold contact band, then one line of links per subject and the legal line. */
export function Footer({ categories, bestSellers }: FooterProps) {
  const enamad = publicEnv.NEXT_PUBLIC_ENAMAD_URL;
  const email = publicEnv.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <footer className="mt-10">
      <FooterRoofline />
      <FooterBand />
      <div className="bg-surface-raised">
        <div className="page-container pt-1 pb-24 lg:pb-2">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-8 lg:py-2">
            <nav aria-label="پیوندهای فروشگاه" className="min-w-0">
              {buildFooterColumns(categories, bestSellers).map((row) => <FooterRow key={row.id} row={row} />)}
            </nav>
            <FooterMarks enamad={enamad} badge={parseEnamadUrl(enamad)} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 border-t border-border text-[0.7rem] text-fg-muted">
            <p className="py-2">© {yearFormat.format(new Date())} {publicEnv.NEXT_PUBLIC_SITE_NAME} — تمامی حقوق محفوظ است.</p>
            <div className="ms-auto lg:hidden"><ThemeToggle /></div>
            {email && <a href={`mailto:${email}`} dir="ltr" className="py-2 hover:text-primary-ink">{email}</a>}
            <nav aria-label="قوانین و مقررات" className="lg:ms-auto">
              <ul className="flex flex-wrap gap-x-4">
                {legalLinks.map((link) => <li key={link.href}><Link href={link.href} className="transition-smooth inline-flex min-h-9 items-center hover:text-primary-ink">{link.label}</Link></li>)}
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
