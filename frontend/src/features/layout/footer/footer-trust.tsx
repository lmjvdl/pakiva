import { CreditCard, Headset, PackageCheck, Tag } from "lucide-react";

const items = [
  { icon: CreditCard, title: "پرداخت امن آنلاین", text: "پرداخت از طریق درگاه بانکی معتبر" },
  { icon: PackageCheck, title: "ارسال با کد رهگیری", text: "پیگیری مرسوله از حساب کاربری" },
  { icon: Tag, title: "قیمت و تخفیف شفاف", text: "قیمت اصلی و نهایی کنار هم" },
  { icon: Headset, title: "پشتیبانی تیکتی", text: "پاسخ‌گویی پیگیری‌شونده" },
] as const;

/** Value-proposition strip (only things the shop actually provides). */
export function FooterTrust() {
  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex items-center gap-3 rounded-2xl bg-primary-soft p-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-raised text-primary-ink">
            <Icon className="size-5" />
          </span>
          <span className="min-w-0">
            <b className="block text-sm">{title}</b>
            <span className="hidden text-xs text-fg-muted sm:block">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
