export type ChannelGroup = "direct" | "iranian" | "global";

export const CHANNEL_GROUPS: { id: ChannelGroup; title: string }[] = [
  { id: "direct", title: "تماس مستقیم" },
  { id: "iranian", title: "پیام‌رسان‌ها و پلتفرم‌های ایرانی" },
  { id: "global", title: "پیام‌رسان‌ها و شبکه‌های اجتماعی" },
];

/** Every channel kind the backend accepts, with its Persian name and display group. */
export const CHANNELS = {
  phone: { label: "تلفن ثابت", group: "direct" },
  mobile: { label: "تلفن همراه", group: "direct" },
  fax: { label: "فکس", group: "direct" },
  sms: { label: "پیامک", group: "direct" },
  email: { label: "ایمیل", group: "direct" },
  website: { label: "وب‌سایت", group: "direct" },
  eitaa: { label: "ایتا", group: "iranian" },
  rubika: { label: "روبیکا", group: "iranian" },
  bale: { label: "بله", group: "iranian" },
  soroush: { label: "سروش پلاس", group: "iranian" },
  igap: { label: "آی‌گپ", group: "iranian" },
  gap: { label: "گپ", group: "iranian" },
  aparat: { label: "آپارات", group: "iranian" },
  telegram: { label: "تلگرام", group: "global" },
  whatsapp: { label: "واتس‌اپ", group: "global" },
  instagram: { label: "اینستاگرام", group: "global" },
  linkedin: { label: "لینکدین", group: "global" },
  x: { label: "ایکس (توییتر)", group: "global" },
  facebook: { label: "فیسبوک", group: "global" },
  youtube: { label: "یوتیوب", group: "global" },
  tiktok: { label: "تیک‌تاک", group: "global" },
  snapchat: { label: "اسنپ‌چت", group: "global" },
  pinterest: { label: "پینترست", group: "global" },
  threads: { label: "تردز", group: "global" },
  reddit: { label: "ردیت", group: "global" },
  github: { label: "گیت‌هاب", group: "global" },
  signal: { label: "سیگنال", group: "global" },
  skype: { label: "اسکایپ", group: "global" },
  discord: { label: "دیسکورد", group: "global" },
  viber: { label: "وایبر", group: "global" },
  line: { label: "لاین", group: "global" },
  wechat: { label: "وی‌چت", group: "global" },
} as const satisfies Record<string, { label: string; group: ChannelGroup }>;

export type ChannelKind = keyof typeof CHANNELS;

export const CHANNEL_KINDS = Object.keys(CHANNELS) as [ChannelKind, ...ChannelKind[]];

export const channelLabel = (kind: ChannelKind): string => CHANNELS[kind].label;
