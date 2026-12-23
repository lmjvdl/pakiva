import { z } from "zod";

import { isValidIban } from "@/features/returns/lib/iban";

export const returnStatusSchema = z.enum(["requested", "approved", "received", "refunded", "rejected", "cancelled"]);
export type ReturnStatus = z.infer<typeof returnStatusSchema>;

export const returnReasonSchema = z.object({ id: z.number(), title: z.string(), requires_photo: z.boolean() });
export type ReturnReason = z.infer<typeof returnReasonSchema>;

export const returnPolicySchema = z.object({
  is_enabled: z.boolean(),
  window_days: z.number(),
  refund_shipping_on_store_fault: z.boolean(),
  terms: z.string(),
  instructions: z.string(),
  reasons: z.array(returnReasonSchema),
});
export type ReturnPolicy = z.infer<typeof returnPolicySchema>;

export const returnItemSchema = z.object({
  id: z.number(),
  title: z.string(),
  sku: z.string(),
  option_name: z.string().default(""),
  color_name: z.string(),
  quantity: z.number(),
  unit_price: z.number(),
  reason_title: z.string(),
  note: z.string(),
  accepted_quantity: z.number().nullable(),
  inspection_note: z.string(),
});

export const returnPhotoSchema = z.object({ id: z.number(), original_name: z.string(), url: z.string() });
export const returnEventSchema = z.object({ status: returnStatusSchema, label: z.string(), created_at: z.string() });

export const returnRequestSchema = z.object({
  number: z.string(),
  status: returnStatusSchema,
  status_label: z.string(),
  order_number: z.string(),
  customer_note: z.string(),
  refund_iban: z.string(),
  refund_holder: z.string(),
  return_tracking_code: z.string(),
  admin_response: z.string(),
  items_refund: z.number(),
  shipping_refund: z.number(),
  adjustment: z.number(),
  adjustment_note: z.string(),
  refund_amount: z.number(),
  refund_reference: z.string(),
  created_at: z.string(),
  received_at: z.string().nullable(),
  refunded_at: z.string().nullable(),
  items: z.array(returnItemSchema),
  photos: z.array(returnPhotoSchema),
  timeline: z.array(returnEventSchema),
  instructions: z.string(),
});
export type ReturnRequest = z.infer<typeof returnRequestSchema>;

const ibanField = z.string().trim().refine((value) => value === "" || isValidIban(value), "شماره شبا نامعتبر است.");

export const returnLineSchema = z.object({
  order_item: z.number(),
  selected: z.boolean(),
  quantity: z.string(),
  reason: z.string(),
  note: z.string().trim().max(500),
});

export const returnFormSchema = z
  .object({
    lines: z.array(returnLineSchema),
    note: z.string().trim().max(1000),
    refund_iban: ibanField,
    refund_holder: z.string().trim().max(100),
  })
  .superRefine((values, context) => {
    if (!values.lines.some((line) => line.selected)) {
      context.addIssue({ code: "custom", path: ["lines"], message: "حداقل یک کالا را انتخاب کنید." });
    }
    values.lines.forEach((line, index) => {
      if (line.selected && !line.reason) context.addIssue({ code: "custom", path: ["lines", index, "reason"], message: "دلیل مرجوعی را انتخاب کنید." });
    });
  });
export type ReturnFormInput = z.input<typeof returnFormSchema>;
export type ReturnFormValues = z.output<typeof returnFormSchema>;
