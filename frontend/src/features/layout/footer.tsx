import Link from "next/link";

import { publicEnv } from "@/lib/env/public";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border py-8 pb-28 text-center text-sm text-fg-muted lg:pb-8">
      <nav className="mb-3 flex justify-center gap-4">
        <Link href="/articles" className="hover:text-primary">مقالات</Link>
        <Link href="/tickets" className="hover:text-primary">پشتیبانی</Link>
      </nav>
      © {publicEnv.NEXT_PUBLIC_SITE_NAME} — فروشگاه آنلاین لوازم یکبار مصرف
    </footer>
  );
}
