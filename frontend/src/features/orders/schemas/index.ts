import { z } from "zod";

import { pickupSchema } from "@/features/checkout/schemas";

export const orderItemSchema = z.object({
  id: z.number(),
  slug: z.string().nullable(),
  title: z.string(),
  image: z.string().nullable(),
  sku: z.string(),
  brand_name: z.string(),
  option_name: z.string().default(""),
  color_name: z.string(),
  color_hex: z.string(),
  quantity: z.number(),
  original_price: z.number(),
  discount_percent: z.number(),
  unit_price: z.number(),
  insurance_cost: z.number(),
  line_total: z.number(),
  is_returnable: z.boolean(),
  returnable_quantity: z.number(),
});

export const orderEventSchema = z.object({ status: z.string(), label: z.string(), created_at: z.string() });

export const orderReturnSchema = z.object({ number: z.string(), status: z.string(), status_label: z.string(), created_at: z.string() });

export const returnInfoSchema = z.object({ eligible: z.boolean(), message: z.string(), deadline: z.string().nullable(), window_days: z.number() });

export const cancellationSchema = z.object({
  refund_amount: z.number(),
  refund_iban: z.string(),
  refund_holder: z.string(),
  refund_status: z.enum(["pending", "refunded"]),
  refund_status_label: z.string(),
  refund_reference: z.string(),
  refunded_at: z.string().nullable(),
});

export const orderSchema = z.object({
  number: z.string(),
  status: z.enum(["pending_payment", "paid", "processing", "packing", "shipped", "delivered", "cancelled"]),
  status_label: z.string(),
  status_message: z.string(),
  receiver_name: z.string(),
  province: z.string(),
  city: z.string(),
  address_line: z.string(),
  items_total: z.number(),
  insurance_total: z.number(),
  discount_code: z.string(),
  discount_amount: z.number(),
  shipping_cost: z.number(),
  shipping_provider: z.string(),
  shipping_pay_on_delivery: z.boolean(),
  shipping_needs_coordination: z.boolean(),
  shipping_note: z.string(),
  shipping_is_pickup: z.boolean(),
  pickup: pickupSchema.nullable(),
  total: z.number(),
  tracking_code: z.string(),
  paid_at: z.string().nullable(),
  created_at: z.string(),
  timeline: z.array(orderEventSchema),
  items: z.array(orderItemSchema),
  return_info: returnInfoSchema,
  returns: z.array(orderReturnSchema),
  can_cancel: z.boolean(),
  /** Refund of a paid order that was cancelled before shipping. */
  cancellation: cancellationSchema.nullable(),
});

export type Order = z.infer<typeof orderSchema>;
