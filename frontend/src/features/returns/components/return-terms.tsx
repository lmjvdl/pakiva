import { ShieldCheck } from "lucide-react";

import type { ReturnPolicy } from "@/features/returns/schemas";
import { formatNumber } from "@/lib/format";

/** The store's return rules as a short list; shared by the policy page, the request form and the order page. */
export function ReturnTerms({ policy }: { policy: Pick<ReturnPolicy, "window_days" | "terms"> }) {
  const lines = policy.terms.split("\n").map((line) => line.trim()).filter(Boolean);
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4 text-sm">
      <h2 className="flex items-center gap-2 font-bold">
        <ShieldCheck className="size-5 text-primary" aria-hidden />
        شرایط مرجوعی کالا
      </h2>
      <p>در صورت شکستگی یا خرابی کالا، تا <b>{formatNumber(policy.window_days)} روز</b> پس از تحویل سفارش می‌توانید درخواست مرجوعی ثبت کنید.</p>
      <ul className="flex list-disc flex-col gap-1.5 ps-5 text-fg-muted">
        {lines.map((line) => <li key={line}>{line}</li>)}
      </ul>
    </section>
  );
}
