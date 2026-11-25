import type { BrandMini, CategoryNode } from "@/features/catalog/schemas";

export interface FooterLink {
  label: string;
  href: string;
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
const TOP_BRANDS = 8;

export const serviceLinks: FooterLink[] = [
  { label: "پشتیبانی و ثبت تیکت", href: "/tickets/new" },
  { label: "پیگیری تیکت‌ها", href: "/tickets" },
  { label: "پیگیری سفارش", href: "/orders" },
  { label: "مقالات و راهنمای خرید", href: "/articles" },
];

export const accountLinks: FooterLink[] = [
  { label: "ورود | ثبت‌نام", href: "/login" },
  { label: "پروفایل من", href: "/profile" },
  { label: "سبد خرید", href: "/cart" },
  { label: "پیشنهادهای شگفت‌انگیز", href: "/amazing" },
];

/** Link columns for the footer: real internal links to the main categories and brands help crawling and users. */
export function buildFooterColumns(categories: CategoryNode[], brands: BrandMini[]): FooterColumnData[] {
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
    { id: "brands", title: "برندها", links: brands.slice(0, TOP_BRANDS).map((b) => ({ label: b.name, href: `/brand/${b.slug}` })) },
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
