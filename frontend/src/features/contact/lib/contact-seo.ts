import type { Metadata } from "next";

import { publicEnv } from "@/lib/env/public";
import { ogCard } from "@/lib/og/cards";
import { absoluteUrl, listingMetadata } from "@/lib/seo";
import type { ContactChannel, ContactPage } from "@/features/contact/schemas";

export const CONTACT_PATH = "/contact";
const DESCRIPTION_LIMIT = 160;

const truncate = (text: string): string => (text.length > DESCRIPTION_LIMIT ? `${text.slice(0, DESCRIPTION_LIMIT - 1)}…` : text);

export function contactMetadata(page: ContactPage): Metadata {
  const description = truncate(page.intro || `راه‌های ارتباط با ${publicEnv.NEXT_PUBLIC_SITE_NAME}؛ تلفن، آدرس، ایتا، روبیکا، تلگرام و سایر پیام‌رسان‌ها.`);
  return listingMetadata(`${page.title} | ${publicEnv.NEXT_PUBLIC_SITE_NAME}`, description, CONTACT_PATH, ogCard("contact"));
}

const byAction = (page: ContactPage, action: ContactChannel["action"]) => page.channels.filter((channel) => channel.action === action);

/** ContactPage JSON-LD whose publisher carries phones, e-mail, address and `sameAs` links of the configured channels. */
export function contactJsonLd(page: ContactPage): Record<string, unknown> {
  const phones = byAction(page, "call").map((channel) => channel.value);
  const emails = byAction(page, "mail").map((channel) => channel.value);
  const sameAs = byAction(page, "visit").filter((channel) => channel.href.startsWith("https://")).map((channel) => channel.href);
  const hasGeo = page.latitude !== null && page.longitude !== null;
  return {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: page.title,
    url: absoluteUrl(CONTACT_PATH),
    inLanguage: "fa-IR",
    mainEntity: {
      "@type": "Organization",
      name: publicEnv.NEXT_PUBLIC_SITE_NAME,
      url: absoluteUrl("/"),
      ...(page.address ? { address: { "@type": "PostalAddress", streetAddress: page.address, postalCode: page.postal_code || undefined, addressCountry: "IR" } } : {}),
      ...(hasGeo ? { geo: { "@type": "GeoCoordinates", latitude: page.latitude, longitude: page.longitude } } : {}),
      ...(phones.length > 0 || emails.length > 0
        ? { contactPoint: { "@type": "ContactPoint", contactType: "customer service", availableLanguage: "fa", ...(phones.length > 0 ? { telephone: phones } : {}), ...(emails.length > 0 ? { email: emails[0] } : {}), ...(page.working_hours ? { hoursAvailable: page.working_hours } : {}) } }
        : {}),
      ...(sameAs.length > 0 ? { sameAs } : {}),
    },
  };
}
