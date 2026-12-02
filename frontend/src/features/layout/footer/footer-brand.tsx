import { Mail, MapPin, Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { publicEnv } from "@/lib/env/public";
import { buildSocialLinks, telHref } from "@/features/layout/footer/footer-data";
import { SocialIcons } from "@/features/layout/footer/social-icons";

/** Brand block: logo, descriptive SEO text, contact details and social links. */
export function FooterBrand() {
  const name = publicEnv.NEXT_PUBLIC_SITE_NAME;
  const phone = publicEnv.NEXT_PUBLIC_CONTACT_PHONE;
  const landline = publicEnv.NEXT_PUBLIC_CONTACT_LANDLINE;
  const email = publicEnv.NEXT_PUBLIC_CONTACT_EMAIL;
  const address = publicEnv.NEXT_PUBLIC_CONTACT_ADDRESS;
  const socials = buildSocialLinks({
    instagram: publicEnv.NEXT_PUBLIC_SOCIAL_INSTAGRAM,
    telegram: publicEnv.NEXT_PUBLIC_SOCIAL_TELEGRAM,
    whatsapp: publicEnv.NEXT_PUBLIC_SOCIAL_WHATSAPP,
    linkedin: publicEnv.NEXT_PUBLIC_SOCIAL_LINKEDIN,
  });
  const row = "flex items-center gap-3 rounded-2xl border border-border bg-surface px-3.5 py-2.5 text-fg-muted";
  const iconBox = "flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-ink";
  return (
    <div className="flex flex-col gap-5">
      <Link href="/" className="flex items-center gap-2.5" aria-label={name}>
        <Image src="/brand/logo.png" alt="" width={48} height={48} className="dark:hidden" />
        <Image src="/brand/logo-on-dark.png" alt="" width={48} height={48} className="hidden dark:block" />
        <span className="text-xl font-black text-primary-ink">{name}</span>
      </Link>
      <p className="max-w-md text-sm leading-7 text-fg-muted">
        {name}، فروشگاه اینترنتی لوازم خانگی؛ خرید آنلاین یخچال، ماشین لباسشویی، اجاق گاز،
        تلویزیون و لوازم آشپزخانه از برندهای معتبر، با نمایش شفاف قیمت و تخفیف و ارسال به سراسر کشور.
      </p>
      <address className="flex flex-col gap-2 text-sm not-italic">
        {landline && (
          <a href={telHref(landline)} className={`${row} transition-smooth hover:border-primary hover:text-primary-ink`}>
            <span className={iconBox}><Phone className="size-4" /></span>
            <span dir="ltr" className="min-w-0 break-all">{landline}</span>
          </a>
        )}
        {phone && (
          <a href={telHref(phone)} className={`${row} transition-smooth hover:border-primary hover:text-primary-ink`}>
            <span className={iconBox}><Phone className="size-4" /></span>
            <span dir="ltr" className="min-w-0 break-all">{phone}</span>
          </a>
        )}
        {email && (
          <a href={`mailto:${email}`} className={`${row} transition-smooth hover:border-primary hover:text-primary-ink`}>
            <span className={iconBox}><Mail className="size-4" /></span>
            <span dir="ltr" className="min-w-0 break-all">{email}</span>
          </a>
        )}
        {address && (
          <p className={row}>
            <span className={iconBox}><MapPin className="size-4" /></span>
            <span className="leading-6">{address}</span>
          </p>
        )}
      </address>
      <SocialIcons links={socials} />
    </div>
  );
}
