import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { JsonLd } from "@/components/ui/json-ld";
import { getContactPage } from "@/features/contact/api";
import { ChannelCard } from "@/features/contact/components/channel-card";
import { ContactHero } from "@/features/contact/components/contact-hero";
import { ContactHighlights } from "@/features/contact/components/contact-highlights";
import { ContactInfo } from "@/features/contact/components/contact-info";
import { ContactTicketCta } from "@/features/contact/components/contact-ticket-cta";
import { contactJsonLd, contactMetadata, CONTACT_PATH } from "@/features/contact/lib/contact-seo";
import { groupChannels } from "@/features/contact/lib/group-channels";

export async function generateMetadata(): Promise<Metadata> {
  return contactMetadata(await getContactPage());
}

/** Server-rendered contact page; every text and channel comes from the admin panel. */
export default async function ContactPage() {
  const page = await getContactPage();
  const sections = groupChannels(page.groups, page.channels);
  return (
    <div className="flex flex-col gap-8">
      <JsonLd data={contactJsonLd(page)} />
      <Breadcrumbs items={[{ name: page.title, href: CONTACT_PATH }]} structuredData />
      <ContactHero title={page.title} intro={page.intro} channels={page.channels} />
      <ContactHighlights page={page} />
      {sections.map((section) => (
        <section key={section.id} aria-labelledby={`channels-${section.id}`} className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span aria-hidden className="h-8 w-1.5 rounded-full bg-primary" />
            <div>
              <h2 id={`channels-${section.id}`} className="text-lg font-black">{section.title}</h2>
              <p className="text-sm text-fg-muted">{section.description}</p>
            </div>
          </div>
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-3">
            {section.channels.map((channel, index) => <ChannelCard key={channel.id} channel={channel} index={index} />)}
          </ul>
        </section>
      ))}
      <ContactInfo page={page} />
      <ContactTicketCta />
    </div>
  );
}
