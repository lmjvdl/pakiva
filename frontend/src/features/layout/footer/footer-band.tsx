import { MapPin, Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { publicEnv } from "@/lib/env/public";
import { toPersianDigits } from "@/lib/format";
import { BackToTop } from "@/features/layout/footer/back-to-top";
import { buildSocialLinks, telHref } from "@/features/layout/footer/footer-data";
import { SocialIcons } from "@/features/layout/footer/social-icons";

/** The gold band: who we are, the number to call in large type, and where the shop stands. */
export function FooterBand() {
  const name = publicEnv.NEXT_PUBLIC_SITE_NAME;
  const phones = [publicEnv.NEXT_PUBLIC_CONTACT_LANDLINE, publicEnv.NEXT_PUBLIC_CONTACT_PHONE, publicEnv.NEXT_PUBLIC_CONTACT_PHONE_SECONDARY].filter((value): value is string => Boolean(value));
  const address = publicEnv.NEXT_PUBLIC_CONTACT_ADDRESS;
  const postalCode = publicEnv.NEXT_PUBLIC_CONTACT_POSTAL_CODE;
  const socials = buildSocialLinks({
    instagram: publicEnv.NEXT_PUBLIC_SOCIAL_INSTAGRAM, telegram: publicEnv.NEXT_PUBLIC_SOCIAL_TELEGRAM,
    whatsapp: publicEnv.NEXT_PUBLIC_SOCIAL_WHATSAPP, linkedin: publicEnv.NEXT_PUBLIC_SOCIAL_LINKEDIN,
  });
  return (
    <div className="bg-primary text-primary-fg">
      <div className="page-container flex flex-wrap items-center gap-x-8 gap-y-2 pt-1 pb-4">
        <Link href="/" aria-label={name} className="flex items-center gap-2.5">
          <span className="grid size-11 place-items-center rounded-2xl bg-on-scrim"><Image src="/brand/logo.png" alt="" width={34} height={34} /></span>
          <span className="leading-tight"><b className="block text-lg font-black">{name}</b><span className="text-xs">فروشگاه اینترنتی لوازم خانگی</span></span>
        </Link>
        {phones.length > 0 && (
          <ul aria-label="تماس با فروشگاه" className="flex flex-wrap items-center gap-x-6 max-lg:order-3 max-lg:w-full lg:mx-auto">
            {phones.map((phone) => (
              <li key={phone}>
                <a href={telHref(phone)} className="transition-smooth flex min-h-11 items-center gap-2 text-base font-black tracking-wide hover:-translate-y-0.5 sm:text-2xl">
                  <Phone aria-hidden className="size-5" /><bdi dir="ltr">{toPersianDigits(phone)}</bdi>
                </a>
              </li>
            ))}
          </ul>
        )}
        <div className="ms-auto flex items-center gap-2 lg:ms-0"><SocialIcons links={socials} /><BackToTop /></div>
        {address && (
          <address className="flex w-full items-start gap-1.5 text-xs leading-6 not-italic max-lg:order-4">
            <MapPin aria-hidden className="mt-1 size-4 shrink-0" />
            <span>{address}{postalCode && <> · کد پستی <bdi>{toPersianDigits(postalCode)}</bdi></>}</span>
          </address>
        )}
      </div>
    </div>
  );
}
