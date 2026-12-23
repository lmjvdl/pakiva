import { Mail, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { publicEnv } from "@/lib/env/public";
import { PhoneLink } from "@/components/ui/phone-link";
import { buildSocialLinks } from "@/features/layout/footer/footer-data";
import { SocialIcons } from "@/features/layout/footer/social-icons";

/** Brand block: logo, descriptive SEO text, contact details and social links. */
export function FooterBrand() {
  const name = publicEnv.NEXT_PUBLIC_SITE_NAME;
  const phones = [
    publicEnv.NEXT_PUBLIC_CONTACT_LANDLINE,
    publicEnv.NEXT_PUBLIC_CONTACT_PHONE,
    publicEnv.NEXT_PUBLIC_CONTACT_PHONE_SECONDARY,
  ].filter((value): value is string => Boolean(value));
  const email = publicEnv.NEXT_PUBLIC_CONTACT_EMAIL;
  const address = publicEnv.NEXT_PUBLIC_CONTACT_ADDRESS;
  const postalCode = publicEnv.NEXT_PUBLIC_CONTACT_POSTAL_CODE;
  const socials = buildSocialLinks({
    instagram: publicEnv.NEXT_PUBLIC_SOCIAL_INSTAGRAM,
    telegram: publicEnv.NEXT_PUBLIC_SOCIAL_TELEGRAM,
    whatsapp: publicEnv.NEXT_PUBLIC_SOCIAL_WHATSAPP,
    linkedin: publicEnv.NEXT_PUBLIC_SOCIAL_LINKEDIN,
  });
  const row = "flex items-center gap-3 rounded-2xl border border-border bg-surface px-3.5 py-2.5 text-fg-muted";
  const iconBox = "flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-ink";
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
      <address className="flex flex-col gap-2 text-sm not-italic">
        {phones.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {phones.map((phone) => (
              <PhoneLink
                key={phone}
                phone={phone}
                className="transition-smooth h-10 rounded-full border border-border bg-surface px-3.5 text-fg-muted hover:border-primary hover:text-primary-ink"
              />
            ))}
          </div>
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
            <span className="leading-6">{address}{postalCode && <span className="block text-xs">کد پستی: <bdi>{postalCode}</bdi></span>}</span>
          </p>
        )}
      </address>
      <SocialIcons links={socials} />
    </div>
  );
}
