import { PageHeader } from "@/features/admin/components/ui/page-header";
import { flows, glossary, tips } from "@/features/accounting/lib/guide-content";

/** Plain-language introduction to the accounting module for people who never used accounting software. */
export function GuideScreen() {
  return (
    <div>
      <PageHeader title="راهنمای حسابداری" description="بدون نیاز به دانش حسابداری: بیشتر کارها خودکار انجام می‌شود و شما فقط اتفاق‌های روزمره را ثبت می‌کنید." />
      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold">قبل از شروع</h2>
        <ul className="grid gap-2 text-sm">
          {tips.map((tip) => <li key={tip} className="rounded-xl border border-border p-3">{tip}</li>)}
        </ul>
      </section>
      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold">کارهای روزمره، قدم‌به‌قدم</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {flows.map((flow) => (
            <article key={flow.title} className="rounded-2xl border border-border p-4">
              <h3 className="mb-2 font-semibold">{flow.title}</h3>
              <ol className="mb-2 list-decimal space-y-1 ps-5 text-sm">{flow.steps.map((step) => <li key={step}>{step}</li>)}</ol>
              <p className="text-sm text-fg-muted">{flow.result}</p>
            </article>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold">معنی واژه‌ها</h2>
        <dl className="grid gap-2 text-sm md:grid-cols-2">
          {glossary.map((item) => <div key={item.term} className="rounded-xl border border-border p-3"><dt className="font-semibold">{item.term}</dt><dd className="text-fg-muted">{item.meaning}</dd></div>)}
        </dl>
      </section>
    </div>
  );
}
