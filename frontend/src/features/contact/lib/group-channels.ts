import { CHANNEL_GROUPS, CHANNELS, type ChannelGroup } from "@/features/contact/lib/channels";
import type { ContactChannel } from "@/features/contact/schemas";

export interface ChannelSection {
  id: ChannelGroup;
  title: string;
  description: string;
  channels: ContactChannel[];
}

/** Splits channels into display groups (keeping the admin's order inside a group) and drops empty groups. */
export function groupChannels(channels: ContactChannel[]): ChannelSection[] {
  return CHANNEL_GROUPS
    .map((group) => ({ ...group, channels: channels.filter((channel) => CHANNELS[channel.kind].group === group.id) }))
    .filter((section) => section.channels.length > 0);
}
