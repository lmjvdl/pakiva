import { z } from "zod";

import { CHANNEL_KINDS } from "@/features/contact/lib/channels";

export const contactChannelSchema = z.object({
  id: z.number(),
  kind: z.enum(CHANNEL_KINDS),
  label: z.string(),
  description: z.string(),
  value: z.string(),
  href: z.string(),
});

export const contactPageSchema = z.object({
  title: z.string(),
  intro: z.string(),
  address: z.string(),
  postal_code: z.string(),
  working_hours: z.string(),
  map_url: z.string(),
  latitude: z.string().nullable(),
  longitude: z.string().nullable(),
  channels: z.array(contactChannelSchema),
});

export type ContactChannel = z.infer<typeof contactChannelSchema>;
export type ContactPage = z.infer<typeof contactPageSchema>;
