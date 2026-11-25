export interface HeroSlide {
  title: string;
  subtitle: string;
  href: string;
  tone: "primary" | "accent";
  image?: string | null;
}

/** Fallback slides shown while no banner is configured in the admin panel. */
export const defaultHeroSlides: HeroSlide[] = [
  { title: "همه‌چیز برای مهمانی بعدی شما", subtitle: "لیوان، بشقاب و ظروف یکبار مصرف با کیفیت", href: "/categories", tone: "primary" },
  { title: "پیشنهادهای شگفت‌انگیز", subtitle: "تخفیف‌های ویژه روی پرفروش‌ترین کالاها", href: "/amazing", tone: "accent" },
  { title: "خرید عمده با قیمت مناسب", subtitle: "مناسب رستوران‌ها، کافه‌ها و مجالس", href: "/products", tone: "primary" },
];
