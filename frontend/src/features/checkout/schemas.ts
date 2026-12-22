import { z } from "zod";

import { toAsciiDigits } from "@/features/auth/schemas";

export const addressSchema = z.object({
  id: z.number(),
  title: z.string(),
  receiver_name: z.string(),
  receiver_mobile: z.string(),
  province: z.number(),
  province_name: z.string(),
  city: z.number(),
  city_name: z.string(),
  postal_code: z.string(),
  address_line: z.string(),
  is_default: z.boolean(),
  is_locked: z.boolean(),
});
export type Address = z.infer<typeof addressSchema>;

const digits = (value: string) => toAsciiDigits(value).trim();

export const addressFormSchema = z.object({
  title: z.string().trim().min(1, "عنوان را وارد کنید."),
  receiver_name: z.string().trim().min(2, "نام گیرنده را وارد کنید."),
  receiver_mobile: z.string().transform(digits).pipe(z.string().regex(/^09\d{9}$/, "شماره موبایل معتبر نیست.")),
  province: z.string().regex(/^\d+$/, "استان را انتخاب کنید."),
  city: z.string().regex(/^\d+$/, "شهر را انتخاب کنید."),
  postal_code: z.string().transform(digits).pipe(z.string().regex(/^\d{10}$/, "کد پستی باید ۱۰ رقم باشد.")),
  address_line: z.string().trim().min(5, "نشانی کوتاه است. نشانی را به‌صورت کامل بنویسید: خیابان، کوچه، پلاک و واحد (حداقل ۵ نویسه)."),
});
export type AddressFormInput = z.input<typeof addressFormSchema>;
export type AddressFormValues = z.output<typeof addressFormSchema>;

export const shippingOptionSchema = z.object({ id: z.number(), title: z.string(), amount: z.number(), pay_on_delivery: z.boolean(), needs_coordination: z.boolean(), note: z.string() });
export type ShippingOption = z.infer<typeof shippingOptionSchema>;

export const pickupSchema = z.object({
  address: z.string(),
  hours: z.array(z.object({ from: z.string(), to: z.string() })),
  note: z.string(),
  confirm_label: z.string(),
});
export type Pickup = z.infer<typeof pickupSchema>;

const paymentGatewaySchema = z.object({ id: z.number(), kind: z.string(), title: z.string(), is_default: z.boolean(), icon: z.string().nullable(), fee_percent: z.string() });
/** A payment method priced for the current order (`fee` and `total` in Toman). */
export const paymentGatewayOptionSchema = paymentGatewaySchema.extend({
  fee: z.number(), total: z.number(), description: z.string(), details: z.string(), fee_note: z.string(),
});
export type PaymentGatewayOption = z.infer<typeof paymentGatewayOptionSchema>;

export const quoteSchema = z.object({
  items_total: z.number(),
  insurance_total: z.number(),
  shipping_cost: z.number().nullable(),
  shipping_provider: z.string().nullable(),
  shipping_provider_id: z.number().nullable(),
  shipping_pay_on_delivery: z.boolean(),
  shipping_needs_coordination: z.boolean(),
  shipping_options: z.array(shippingOptionSchema),
  shipping_unavailable: z.boolean(),
  shipping_message: z.string().nullable(),
  pickup: pickupSchema.nullable(),
  discount_code: z.string(),
  discount_amount: z.number(),
  gateways: z.array(paymentGatewayOptionSchema),
  total: z.number(),
});

export const discountCheckSchema = z.object({ code: z.string(), discount_amount: z.number() });

export const checkoutResultSchema = z.object({ order_number: z.string(), payment_url: z.string() });
