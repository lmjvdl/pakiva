import { formatToman } from "@/lib/format";
import type { CategoryNode, ProductListItem } from "@/features/catalog/schemas";

export interface FooterLink {
  label: string;
  href: string;
  /** Product thumbnail and price line, set only for best-seller entries. */
  image?: string | null;
  caption?: string;
}

export interface FooterColumnData {
  id: string;
  title: string;
  links: FooterLink[];
}

export interface SocialLink {
  id: "instagram" | "telegram" | "whatsapp" | "linkedin";
  label: string;
  href: string;
}

const TOP_CATEGORIES = 8;
const TOP_BEST_SELLERS = 4;

export const serviceLinks: FooterLink[] = [
  { label: "پشتیبانی و ثبت تیکت", href: "/tickets/new" },
  { label: "پیگیری تیکت‌ها", href: "/tickets" },
  { label: "پیگیری سفارش", href: "/orders" },
  { label: "شرایط مرجوعی کالا", href: "/return-policy" },
  { label: "مقالات و راهنمای خرید", href: "/articles" },
  { label: "ارتباط با ما", href: "/contact" },
  { label: "انتقادات و پیشنهادات", href: "/feedback" },
  { label: "نظرسنجی‌ها", href: "/surveys" },
];

/** Policy pages every online shop must link from every page (also required for the e-Namad review). */
export const legalLinks: FooterLink[] = [
  { label: "شرایط و قوانین استفاده", href: "/terms" },
  { label: "حریم خصوصی", href: "/privacy" },
  { label: "هزینه و زمان ارسال", href: "/shipping" },
  { label: "روش‌های پرداخت", href: "/payment-methods" },
  { label: "شرایط مرجوعی کالا", href: "/return-policy" },
];

export const accountLinks: FooterLink[] = [
  { label: "ورود | ثبت‌نام", href: "/login" },
  { label: "پروفایل من", href: "/profile" },
  { label: "سبد خرید", href: "/cart" },
  { label: "پیشنهادهای شگفت‌انگیز", href: "/amazing" },
];

/** Link columns for the footer: real internal links to the main categories and best-selling products help crawling and users. */
export function buildFooterColumns(categories: CategoryNode[], bestSellers: ProductListItem[]): FooterColumnData[] {
  return [
    {
      id: "categories",
      title: "دسته‌بندی‌ها",
      links: [
        { label: "همه محصولات", href: "/products" },
        ...categories.slice(0, TOP_CATEGORIES).map((c) => ({ label: c.name, href: `/category/${c.slug}` })),
        { label: "همه دسته‌بندی‌ها", href: "/categories" },
      ],
    },
    {
      id: "best-sellers",
      title: "پرفروش‌ترین‌ها",
      links: bestSellers.slice(0, TOP_BEST_SELLERS).map((p) => ({
        label: p.title, href: `/product/${p.slug}`, image: p.cover, caption: formatToman(p.final_price),
      })),
    },
    { id: "service", title: "خدمات مشتریان", links: serviceLinks },
    { id: "account", title: "حساب کاربری", links: accountLinks },
  ].filter((column) => column.links.length > 0);
}

interface SocialSources {
  instagram?: string;
  telegram?: string;
  whatsapp?: string;
  linkedin?: string;
}

/** Only configured networks are shown. */
export function buildSocialLinks(sources: SocialSources): SocialLink[] {
  const all: SocialLink[] = [
    { id: "instagram", label: "اینستاگرام", href: sources.instagram ?? "" },
    { id: "telegram", label: "تلگرام", href: sources.telegram ?? "" },
    { id: "whatsapp", label: "واتس‌اپ", href: sources.whatsapp ?? "" },
    { id: "linkedin", label: "لینکدین", href: sources.linkedin ?? "" },
  ];
  return all.filter((item) => item.href !== "");
}

/** Phone number as a tel: href (digits and leading + only). */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export interface EnamadBadge {
  /** Verification page on trustseal.enamad.ir. */
  href: string;
  /** Official badge image for the same id/code. */
  image: string;
}

/** The official badge needs the `id` and `Code` query values of the trust-seal URL; anything else falls back to a text link. */
export function parseEnamadUrl(url: string | undefined): EnamadBadge | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const id = parsed.searchParams.get("id");
    const code = parsed.searchParams.get("Code") ?? parsed.searchParams.get("code");
    if (!id || !code || !/^[\w-]+$/.test(id) || !/^[\w-]+$/.test(code) || !parsed.hostname.endsWith("enamad.ir")) return null;
    return { href: url, image: `https://trustseal.enamad.ir/logo.aspx?id=${id}&Code=${code}` };
  } catch {
    return null;
  }
}
