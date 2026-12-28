import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";

import { getReturnPolicy } from "@/features/returns/api";
import { ReturnTerms } from "@/features/returns/components/return-terms";
import { ogCard } from "@/lib/og/cards";
import { listingMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return listingMetadata("شرایط مرجوعی کالا", "مهلت، شرایط و روش مرجوع کردن کالا و دریافت وجه.", "/return-policy", ogCard("return-policy"));
}

const STEPS = [
  "از صفحه‌ی سفارش، «ثبت درخواست مرجوعی» را بزنید و کالا و دلیل را انتخاب کنید.",
  "تیم ما درخواست را بررسی می‌کند و نتیجه را پیامک می‌کند.",
  "پس از تأیید، کالا را طبق راهنما برای ما ارسال کنید.",
  "کالا در انبار بازرسی می‌شود و مبلغ پذیرفته‌شده به شبای شما واریز می‌شود.",
];

export default async function ReturnPolicyPage() {
  const policy = await getReturnPolicy();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Breadcrumbs items={[{ name: "شرایط مرجوعی", href: "/return-policy" }]} />
      <h1 className="text-xl font-black">شرایط مرجوعی کالا</h1>
      {!policy.is_enabled && <p className="rounded-card bg-warning/20 p-3 text-sm">در حال حاضر ثبت درخواست مرجوعی جدید ممکن نیست.</p>}
      <ReturnTerms policy={policy} />
      <section className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4 text-sm">
        <h2 className="font-bold">مراحل مرجوع کردن</h2>
        <ol className="flex list-decimal flex-col gap-2 ps-5 text-fg-muted">{STEPS.map((step) => <li key={step}>{step}</li>)}</ol>
        {policy.refund_shipping_on_store_fault && <p className="text-xs text-fg-muted">اگر مشکل از طرف فروشگاه باشد (کالای آسیب‌دیده، معیوب یا اشتباه) و کل سفارش را مرجوع کنید، هزینه‌ی ارسال هم بازگردانده می‌شود.</p>}
      </section>
    </div>
  );
}
