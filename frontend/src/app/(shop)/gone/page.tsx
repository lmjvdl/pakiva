import type { Metadata } from "next";
import Link from "next/link";

import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.goneTitle, robots: { index: false, follow: true } };

/** Rendered (with HTTP 410) by the proxy for URLs of deleted products, categories, brands and articles. */
export default function GonePage() {
  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
      <p className="text-6xl font-black text-primary-ink">۴۱۰</p>
      <h1 className="text-lg font-bold">{strings.goneTitle}</h1>
      <p className="text-sm text-fg-muted">{strings.goneBody}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link href="/categories" className="rounded-xl bg-primary px-5 py-2.5 text-sm text-primary-fg">{strings.goneCategories}</Link>
        <Link href="/" className="rounded-xl border border-border px-5 py-2.5 text-sm">{strings.goneHome}</Link>
      </div>
    </section>
  );
}
