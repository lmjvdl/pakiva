import type { LucideIcon } from "lucide-react";
import { Sparkles, WashingMachine } from "lucide-react";

/** Serializable icon keys so slides can cross the server/client boundary. */
export type HeroIconName = "appliance" | "offer" | "accessory";

export interface HeroSlide {
  title: string;
  subtitle: string;
  href: string;
  tone: "primary" | "accent";
  image?: string | null;
  /** Small label above the title. */
  eyebrow?: string;
  /** Call-to-action label. */
  cta?: string;
  /** Large decorative icon shown when the slide has no image. */
  icon?: HeroIconName;
}

export interface HeroPromo {
  title: string;
  subtitle: string;
  href: string;
  icon: LucideIcon;
  tone: "primary" | "accent";
}

/** Fallback slides shown while no banner is configured in the admin panel. */
export const defaultHeroSlides: HeroSlide[] = [
  { eyebrow: "لوازم خانگی", title: "همه‌چیز برای خانه‌ی شما", subtitle: "یخچال، لباسشویی و لوازم آشپزخانه با گارانتی معتبر", href: "/categories", tone: "primary", cta: "مشاهده دسته‌بندی‌ها", icon: "appliance" },
  { eyebrow: "شگفت‌انگیز", title: "پیشنهادهای شگفت‌انگیز", subtitle: "تخفیف‌های ویژه روی پرفروش‌ترین کالاها", href: "/amazing", tone: "accent", cta: "دیدن تخفیف‌ها", icon: "offer" },
  { eyebrow: "لوازم جانبی دیجیتال", title: "لوازم جانبی موبایل و لپ‌تاپ", subtitle: "شارژر، هدفون، پاوربانک، کیف و کاور با کیفیت اصل", href: "/products", tone: "primary", cta: "خرید محصولات", icon: "accessory" },
];

/** Side tiles shown next to the main slider on larger screens. */
export const heroPromos: HeroPromo[] = [
  { title: "شگفت‌انگیزها", subtitle: "تخفیف‌های محدود", href: "/amazing", icon: Sparkles, tone: "accent" },
  { title: "لوازم آشپزخانه", subtitle: "از لباسشویی تا اجاق", href: "/categories", icon: WashingMachine, tone: "primary" },
];
