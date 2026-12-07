import { z } from "zod";

export const channelActionSchema = z.enum(["call", "sms", "mail", "chat", "visit", "none"]);

export const contactGroupSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string(),
});

export const contactChannelSchema = z.object({
  id: z.number(),
  name: z.string(),
  group: z.number(),
  logo: z.string(),
  action: channelActionSchema,
  action_label: z.string(),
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
  groups: z.array(contactGroupSchema),
  channels: z.array(contactChannelSchema),
});

export type ChannelAction = z.infer<typeof channelActionSchema>;
export type ContactGroup = z.infer<typeof contactGroupSchema>;
export type ContactChannel = z.infer<typeof contactChannelSchema>;
export type ContactPage = z.infer<typeof contactPageSchema>;
