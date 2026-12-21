import Link from "next/link";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { LEGAL_UPDATED_AT, legalDocuments } from "@/features/legal/content";
import type { LegalDocument } from "@/features/legal/types";

/** Readable long-form page: summary, sticky table of contents on desktop, numbered sections, links to the sibling policies. */
export function LegalPage({ document }: { document: LegalDocument }) {
  const siblings = legalDocuments.filter((item) => item.slug !== document.slug);
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <Breadcrumbs structuredData items={[{ name: document.title, href: `/${document.slug}` }]} />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-black">{document.title}</h1>
        <p className="max-w-2xl text-sm leading-7 text-fg-muted">{document.summary}</p>
        <p className="text-xs text-fg-muted">آخرین به‌روزرسانی: {LEGAL_UPDATED_AT}</p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
        <nav aria-label="فهرست مطالب" className="h-fit rounded-card border border-border bg-surface-raised p-4 text-sm lg:sticky lg:top-24">
          <p className="mb-2 font-bold">فهرست مطالب</p>
          <ol className="flex flex-col gap-1.5">
            {document.sections.map((section, index) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="transition-smooth flex min-h-9 items-center gap-2 text-fg-muted hover:text-primary-ink">
                  <span className="text-xs tabular-nums">{(index + 1).toLocaleString("fa-IR")}.</span>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="flex flex-col gap-4">
          {document.sections.map((section, index) => (
            <section key={section.id} id={section.id} className="scroll-mt-24 flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-5">
              <h2 className="text-base font-black">
                <span className="me-2 text-primary-ink tabular-nums">{(index + 1).toLocaleString("fa-IR")}.</span>
                {section.title}
              </h2>
              {section.paragraphs?.map((text) => <p key={text} className="text-sm leading-8 text-fg-muted">{text}</p>)}
              {section.items && (
                <ul className="flex list-disc flex-col gap-2 ps-5 text-sm leading-8 text-fg-muted">
                  {section.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              )}
            </section>
          ))}
          <p className="text-sm text-fg-muted">
            سؤالی دارید؟ <Link href="/tickets/new" className="text-primary-ink underline-offset-4 hover:underline">ثبت تیکت</Link> یا <Link href="/contact" className="text-primary-ink underline-offset-4 hover:underline">ارتباط با ما</Link>.
          </p>
          <ul className="flex flex-wrap gap-2 text-xs">
            {siblings.map((item) => (
              <li key={item.slug}>
                <Link href={`/${item.slug}`} className="transition-smooth inline-flex min-h-9 items-center rounded-full border border-border px-3 text-fg-muted hover:border-primary hover:text-primary-ink">{item.title}</Link>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </div>
  );
}
