export interface HeroSlide {
  title: string;
  subtitle: string;
  href: string;
  tone: "primary" | "accent";
  image?: string | null;
}

/** Fallback slides shown while no banner is configured in the admin panel. */
export const defaultHeroSlides: HeroSlide[] = [
  { title: "همه‌چیز برای خانه‌ی شما", subtitle: "لوازم خانگی و تجهیزات دیجیتال با گارانتی معتبر", href: "/categories", tone: "primary" },
  { title: "پیشنهادهای شگفت‌انگیز", subtitle: "تخفیف‌های ویژه روی پرفروش‌ترین کالاها", href: "/amazing", tone: "accent" },
  { title: "خرید مطمئن با قیمت مناسب", subtitle: "مناسب خانه، آشپزخانه و محل کار", href: "/products", tone: "primary" },
];
