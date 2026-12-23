import { CreditCard, Headset, PackageCheck, Tag } from "lucide-react";

const items = [
  { icon: CreditCard, title: "پرداخت امن آنلاین", text: "نقدی، اعتباری و اقساطی با دیجی‌پی" },
  { icon: PackageCheck, title: "ارسال با کد رهگیری", text: "پیگیری مرسوله از حساب کاربری" },
  { icon: Tag, title: "قیمت و تخفیف شفاف", text: "قیمت اصلی و نهایی کنار هم" },
  { icon: Headset, title: "پشتیبانی تیکتی", text: "پاسخ‌گویی پیگیری‌شونده" },
] as const;

/** Value-proposition band (only things the shop actually provides): one soft card with hairline dividers. */
export function FooterTrust() {
  return (
    <ul className="grid grid-cols-2 overflow-hidden rounded-3xl border border-border bg-surface shadow-card lg:grid-cols-4">
      {items.map(({ icon: Icon, title, text }, index) => (
        <li
          key={title}
          className={`flex flex-col items-center gap-2 p-4 text-center lg:flex-row lg:gap-3 lg:py-3 lg:text-start ${index % 2 === 1 ? "border-s border-border" : ""} ${index > 1 ? "border-t border-border lg:border-t-0" : ""} ${index > 0 ? "lg:border-s" : ""}`}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary-ink">
            <Icon className="size-5" />
          </span>
          <span className="min-w-0">
            <b className="block text-sm">{title}</b>
            <span className="mt-0.5 block text-xs leading-5 text-fg-muted">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
