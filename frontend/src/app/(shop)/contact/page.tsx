import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { JsonLd } from "@/components/ui/json-ld";
import { getContactPage } from "@/features/contact/api";
import { ChannelCard } from "@/features/contact/components/channel-card";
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
      <header className="flex flex-col gap-2">
        <h1 className="text-xl font-black">{page.title}</h1>
        {page.intro && <p className="max-w-3xl text-sm leading-8 text-fg-muted">{page.intro}</p>}
      </header>
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-6">
          {sections.map((section) => (
            <section key={section.id} aria-labelledby={`channels-${section.id}`} className="flex flex-col gap-3">
              <h2 id={`channels-${section.id}`} className="text-base font-bold">{section.title}</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {section.channels.map((channel) => <ChannelCard key={channel.id} channel={channel} />)}
              </ul>
            </section>
          ))}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start"><ContactInfo page={page} /></aside>
      </div>
    </div>
  );
}
