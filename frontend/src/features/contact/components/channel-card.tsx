import { cn } from "@/lib/cn";
import { ChannelIcon } from "@/features/contact/components/channel-icon";
import { channelLabel } from "@/features/contact/lib/channels";
import type { ContactChannel } from "@/features/contact/schemas";

const CARD = "flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-surface-raised p-3";
const LINK = "transition-smooth hover:-translate-y-0.5 hover:border-primary hover:bg-primary-soft";

/** One contact channel: brand icon, its Persian name (or the admin's caption) and the number/id, as a link when it has one. */
export function ChannelCard({ channel }: { channel: ContactChannel }) {
  const name = channelLabel(channel.kind);
  const external = channel.href.startsWith("http");
  const body = (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-ink">
        <ChannelIcon kind={channel.kind} className="size-6" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-bold">{channel.label ? `${name} · ${channel.label}` : name}</span>
        <span dir="ltr" className="truncate text-start text-sm text-fg-muted">{channel.value}</span>
      </span>
    </>
  );
  if (!channel.href) return <li className={CARD}>{body}</li>;
  return (
    <li>
      <a
        href={channel.href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer me" } : {})}
        className={cn(CARD, LINK)}
      >
        {body}
      </a>
    </li>
  );
}
