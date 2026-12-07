import { ChannelIcon } from "@/features/contact/components/channel-icon";
import type { ContactChannel } from "@/features/contact/schemas";

const QUICK_ACTIONS = 2;
const DEFAULT_INTRO = "هر سؤالی درباره‌ی محصولات، سفارش یا ارسال دارید، از هر راهی که برایتان راحت‌تر است با ما در میان بگذارید؛ کارشناسان ما پاسخگو هستند.";
const QUICK_ACTIONS_SET = new Set<ContactChannel["action"]>(["call", "mail", "sms"]);

interface ContactHeroProps {
  title: string;
  intro: string;
  channels: ContactChannel[];
}

/** Bold full-width hero: title, intro and one-tap call/mail buttons. */
export function ContactHero({ title, intro, channels }: ContactHeroProps) {
  const quick = channels.filter((channel) => channel.href && QUICK_ACTIONS_SET.has(channel.action)).slice(0, QUICK_ACTIONS);
  return (
    <header className="relative overflow-hidden rounded-card bg-primary text-primary-fg">
      <span aria-hidden className="bg-dots pointer-events-none absolute inset-0 opacity-10" />
      <span aria-hidden className="pointer-events-none absolute -start-24 -top-24 size-80 rounded-full bg-primary-fg opacity-10" />
      <span aria-hidden className="pointer-events-none absolute -bottom-28 end-1/3 size-72 rounded-full bg-accent opacity-20" />
      <div className="relative p-6 sm:p-10 lg:p-14">
        <div className="flex flex-col gap-5">
          <span className="w-fit rounded-full bg-primary-fg/15 px-4 py-1.5 text-xs font-bold">پاسخگوی شما هستیم</span>
          <h1 className="text-3xl font-black leading-tight sm:text-4xl lg:text-5xl">{title}</h1>
          <p className="max-w-xl text-sm leading-8 opacity-90 sm:text-base sm:leading-9">{intro || DEFAULT_INTRO}</p>
          {quick.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-1">
              {quick.map((channel, index) => (
                <a
                  key={channel.id} href={channel.href}
                  className={`transition-smooth flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-bold hover:-translate-y-0.5 ${index === 0 ? "bg-primary-fg text-primary-ink shadow-card" : "bg-primary-fg/15 hover:bg-primary-fg/25"}`}
                >
                  <ChannelIcon logo={channel.logo} className="size-6" />
                  <span>{channel.action_label}</span>
                  <span dir="ltr" className="opacity-80">{channel.value}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
