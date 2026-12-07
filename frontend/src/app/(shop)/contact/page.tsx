import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { JsonLd } from "@/components/ui/json-ld";
import { getContactPage } from "@/features/contact/api";
import { ChannelCard } from "@/features/contact/components/channel-card";
import { ContactHero } from "@/features/contact/components/contact-hero";
import { ContactInfo } from "@/features/contact/components/contact-info";
import { contactJsonLd, contactMetadata, CONTACT_PATH } from "@/features/contact/lib/contact-seo";
import { groupChannels } from "@/features/contact/lib/group-channels";

export async function generateMetadata(): Promise<Metadata> {
  return contactMetadata(await getContactPage());
}

/** Server-rendered contact page; every text and channel comes from the admin panel. */
export default async function ContactPage() {
  const page = await getContactPage();
  const sections = groupChannels(page.channels);
  return (
    <div className="flex flex-col gap-6">
      <JsonLd data={contactJsonLd(page)} />
      <Breadcrumbs items={[{ name: page.title, href: CONTACT_PATH }]} structuredData />
      <ContactHero title={page.title} intro={page.intro} channels={page.channels} />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-8">
          {sections.map((section) => (
            <section key={section.id} aria-labelledby={`channels-${section.id}`} className="flex flex-col gap-3">
              <div>
                <h2 id={`channels-${section.id}`} className="text-lg font-black">{section.title}</h2>
                <p className="text-sm text-fg-muted">{section.description}</p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {section.channels.map((channel, index) => <ChannelCard key={channel.id} channel={channel} index={index} />)}
              </ul>
            </section>
          ))}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start"><ContactInfo page={page} /></aside>
      </div>
    </div>
  );
}
