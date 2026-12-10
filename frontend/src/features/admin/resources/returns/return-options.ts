import type { Tone } from "@/features/admin/components/ui/tone-badge";

export const returnStatusOptions = [
  { value: "requested", label: "در انتظار بررسی" },
  { value: "approved", label: "تأییدشده، در انتظار ارسال کالا" },
  { value: "received", label: "دریافت‌شده، در انتظار بازپرداخت" },
  { value: "refunded", label: "بازپرداخت‌شده" },
  { value: "rejected", label: "ردشده" },
  { value: "cancelled", label: "لغوشده" },
];

export const returnStatusTone: Record<string, Tone> = {
  requested: "warning", approved: "primary", received: "primary", refunded: "success", rejected: "danger", cancelled: "neutral",
};

/** Admin route of a private return photo: the API gives `/api/admin/returns/photos/<id>/`. */
export const adminPhotoHref = (apiUrl: string): string => apiUrl.replace(/^\/api\/admin/, "/bff-admin");
