import { ChevronLeft } from "lucide-react";

import { cn } from "@/lib/cn";
import { ChannelIcon } from "@/features/contact/components/channel-icon";
import { ACTION_LABELS, CHANNELS } from "@/features/contact/lib/channels";
import type { ContactChannel } from "@/features/contact/schemas";

const STAGGER_MS = 60;
const MAX_STAGGER_STEPS = 8;

interface ChannelCardProps {
  channel: ContactChannel;
  /** Position inside its group; drives the staggered entrance. */
  index: number;
}

/** One contact channel as a card: icon, name, the admin's description, the number/id and a call to action. */
export function ChannelCard({ channel, index }: ChannelCardProps) {
  const meta = CHANNELS[channel.kind];
  const external = channel.href.startsWith("http");
  const action = channel.href ? ACTION_LABELS[meta.action] : "";
  const body = (
    <>
      <span className="flex items-center gap-3">
        <span className="transition-smooth flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary-ink group-hover:scale-105 group-hover:bg-primary group-hover:text-primary-fg">
          <ChannelIcon kind={channel.kind} className="size-6" />
        </span>
        <span className="min-w-0">
          <span className="block font-bold">{meta.label}</span>
          {channel.label && <span className="block text-xs text-fg-muted">{channel.label}</span>}
        </span>
      </span>
      {channel.description && <span className="text-sm leading-7 text-fg-muted">{channel.description}</span>}
      <span className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
        <span dir="ltr" className="min-w-0 truncate text-sm font-medium">{channel.value}</span>
        {action && (
          <span className="flex shrink-0 items-center gap-0.5 text-xs font-bold text-primary-ink">
            {action}
            <ChevronLeft aria-hidden className="transition-smooth size-4 group-hover:-translate-x-1" />
          </span>
        )}
      </span>
    </>
  );
  const base = "group animate-fade-up flex h-full flex-col gap-3 rounded-card border border-border bg-surface-raised p-4";
  const style = { animationDelay: `${Math.min(index, MAX_STAGGER_STEPS) * STAGGER_MS}ms` };
  if (!channel.href) return <li className={base} style={style}>{body}</li>;
  return (
    <li>
      <a
        href={channel.href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer me" } : {})}
        className={cn(base, "transition-smooth hover:-translate-y-1 hover:border-primary hover:shadow-card")}
        style={style}
      >
        {body}
      </a>
    </li>
  );
}
