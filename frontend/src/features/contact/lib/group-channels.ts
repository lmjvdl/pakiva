import type { ContactChannel, ContactGroup } from "@/features/contact/schemas";

export interface ChannelSection extends ContactGroup {
  channels: ContactChannel[];
}

/** Attaches each channel to its group (the backend already sorted both) and drops empty groups. */
export function groupChannels(groups: ContactGroup[], channels: ContactChannel[]): ChannelSection[] {
  return groups
    .map((group) => ({ ...group, channels: channels.filter((channel) => channel.group === group.id) }))
    .filter((section) => section.channels.length > 0);
}
