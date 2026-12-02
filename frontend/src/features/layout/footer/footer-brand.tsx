import { Mail, MapPin, Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { publicEnv } from "@/lib/env/public";
import { toPersianDigits } from "@/lib/format";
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
  const row = "flex items-start gap-2.5 text-fg-muted";
  return (
    <div className="flex flex-col gap-4">
      <Link href="/" className="flex items-center gap-2.5" aria-label={name}>
        <Image src="/brand/logo.png" alt="" width={48} height={48} className="dark:hidden" />
        <Image src="/brand/logo-on-dark.png" alt="" width={48} height={48} className="hidden dark:block" />
        <span className="text-xl font-black text-primary-ink">{name}</span>
      </Link>
      <p className="max-w-md text-sm leading-7 text-fg-muted">
        {name}، فروشگاه اینترنتی لوازم خانگی؛ خرید آنلاین یخچال، ماشین لباسشویی، اجاق گاز،
        تلویزیون و لوازم آشپزخانه از برندهای معتبر، با نمایش شفاف قیمت و تخفیف و ارسال به سراسر کشور.
      </p>
      <address className="flex flex-col gap-2.5 text-sm not-italic">
        {landline && (
          <a href={telHref(landline)} className={`${row} transition-smooth w-fit hover:text-primary-ink`}>
            <Phone className="mt-0.5 size-4 shrink-0" />
            <span dir="ltr">{toPersianDigits(landline)}</span>
          </a>
        )}
        {phone && (
          <a href={telHref(phone)} className={`${row} transition-smooth w-fit hover:text-primary-ink`}>
            <Phone className="mt-0.5 size-4 shrink-0" />
            <span dir="ltr">{phone}</span>
          </a>
        )}
        {email && (
          <a href={`mailto:${email}`} className={`${row} transition-smooth w-fit hover:text-primary-ink`}>
            <Mail className="mt-0.5 size-4 shrink-0" />
            <span dir="ltr">{email}</span>
          </a>
        )}
        {address && (
          <p className={row}>
            <MapPin className="mt-0.5 size-4 shrink-0" />
            {address}
          </p>
        )}
      </address>
      <SocialIcons links={socials} />
    </div>
  );
}
