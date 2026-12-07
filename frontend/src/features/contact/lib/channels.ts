export type ChannelGroup = "direct" | "iranian" | "global";

export const CHANNEL_GROUPS: { id: ChannelGroup; title: string; description: string }[] = [
  { id: "direct", title: "تماس مستقیم", description: "سریع‌ترین راه برای پیگیری سفارش، مشاوره‌ی خرید و دریافت پاسخ." },
  { id: "iranian", title: "پیام‌رسان‌های ایرانی", description: "از پیام‌رسان‌های داخلی که همیشه در دسترس شماست، پیام بدهید." },
  { id: "global", title: "پیام‌رسان‌ها و شبکه‌های اجتماعی", description: "اخبار، تخفیف‌ها و معرفی محصولات جدید را دنبال کنید یا پیام بدهید." },
];

export type ChannelAction = "call" | "sms" | "mail" | "chat" | "visit" | "none";

export const ACTION_LABELS: Record<ChannelAction, string> = {
  call: "تماس بگیرید", sms: "ارسال پیامک", mail: "ارسال ایمیل", chat: "شروع گفتگو", visit: "مشاهده صفحه", none: "",
};

/** Every channel kind the backend accepts, with its Persian name and display group. */
export const CHANNELS = {
  phone: { label: "تلفن ثابت", group: "direct", action: "call" },
  mobile: { label: "تلفن همراه", group: "direct", action: "call" },
  fax: { label: "فکس", group: "direct", action: "none" },
  sms: { label: "پیامک", group: "direct", action: "sms" },
  email: { label: "ایمیل", group: "direct", action: "mail" },
  website: { label: "وب‌سایت", group: "direct", action: "visit" },
  eitaa: { label: "ایتا", group: "iranian", action: "chat" },
  rubika: { label: "روبیکا", group: "iranian", action: "chat" },
  bale: { label: "بله", group: "iranian", action: "chat" },
  soroush: { label: "سروش پلاس", group: "iranian", action: "chat" },
  igap: { label: "آی‌گپ", group: "iranian", action: "chat" },
  gap: { label: "گپ", group: "iranian", action: "chat" },
  aparat: { label: "آپارات", group: "iranian", action: "visit" },
  telegram: { label: "تلگرام", group: "global", action: "chat" },
  whatsapp: { label: "واتس‌اپ", group: "global", action: "chat" },
  instagram: { label: "اینستاگرام", group: "global", action: "visit" },
  linkedin: { label: "لینکدین", group: "global", action: "visit" },
  x: { label: "ایکس (توییتر)", group: "global", action: "visit" },
  facebook: { label: "فیسبوک", group: "global", action: "visit" },
  youtube: { label: "یوتیوب", group: "global", action: "visit" },
  tiktok: { label: "تیک‌تاک", group: "global", action: "visit" },
  snapchat: { label: "اسنپ‌چت", group: "global", action: "visit" },
  pinterest: { label: "پینترست", group: "global", action: "visit" },
  threads: { label: "تردز", group: "global", action: "visit" },
  reddit: { label: "ردیت", group: "global", action: "visit" },
  github: { label: "گیت‌هاب", group: "global", action: "visit" },
  signal: { label: "سیگنال", group: "global", action: "chat" },
  skype: { label: "اسکایپ", group: "global", action: "chat" },
  discord: { label: "دیسکورد", group: "global", action: "chat" },
  viber: { label: "وایبر", group: "global", action: "chat" },
  line: { label: "لاین", group: "global", action: "chat" },
  wechat: { label: "وی‌چت", group: "global", action: "chat" },
} as const satisfies Record<string, { label: string; group: ChannelGroup; action: ChannelAction }>;

export type ChannelKind = keyof typeof CHANNELS;

export const CHANNEL_KINDS = Object.keys(CHANNELS) as [ChannelKind, ...ChannelKind[]];

export const channelLabel = (kind: ChannelKind): string => CHANNELS[kind].label;
