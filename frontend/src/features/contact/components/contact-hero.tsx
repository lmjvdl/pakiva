import { Headset } from "lucide-react";

import { ChannelIcon } from "@/features/contact/components/channel-icon";
import { CHANNELS } from "@/features/contact/lib/channels";
import type { ContactChannel } from "@/features/contact/schemas";

const QUICK_ACTIONS = 3;
const QUICK_KINDS = new Set(["call", "mail", "sms"]);

interface ContactHeroProps {
  title: string;
  intro: string;
  channels: ContactChannel[];
}

/** Page header with the intro text and one-tap buttons for the first call/mail channels. */
export function ContactHero({ title, intro, channels }: ContactHeroProps) {
  const quick = channels.filter((channel) => channel.href && QUICK_KINDS.has(CHANNELS[channel.kind].action)).slice(0, QUICK_ACTIONS);
  return (
    <header className="relative overflow-hidden rounded-card border border-border bg-linear-to-br from-primary-soft to-surface-raised p-5 sm:p-8">
      <span aria-hidden className="pointer-events-none absolute -start-12 -top-16 size-56 rounded-full bg-primary opacity-10" />
      <span aria-hidden className="pointer-events-none absolute -bottom-20 -end-10 size-48 rounded-full bg-accent opacity-10" />
      <div className="relative flex flex-col gap-4">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-fg shadow-card">
          <Headset aria-hidden className="size-7" />
        </span>
        <h1 className="text-2xl font-black sm:text-3xl">{title}</h1>
        {intro && <p className="max-w-2xl text-sm leading-8 text-fg-muted sm:text-base">{intro}</p>}
        {quick.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {quick.map((channel) => (
              <a
                key={channel.id} href={channel.href}
                className="transition-smooth flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-fg shadow-card hover:bg-primary-strong"
              >
                <ChannelIcon kind={channel.kind} className="size-4" />
                <span dir="ltr">{channel.value}</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
