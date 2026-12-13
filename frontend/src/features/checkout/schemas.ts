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
  address_line: z.string().trim().min(15, "نشانی کوتاه است. نشانی را به‌صورت کامل بنویسید: خیابان، کوچه، پلاک و واحد (حداقل ۱۵ نویسه)."),
});
export type AddressFormInput = z.input<typeof addressFormSchema>;
export type AddressFormValues = z.output<typeof addressFormSchema>;

export const shippingOptionSchema = z.object({ id: z.number(), title: z.string(), amount: z.number() });
export type ShippingOption = z.infer<typeof shippingOptionSchema>;

export const fallbackOptionSchema = z.object({ id: z.number(), title: z.string(), note: z.string() });
export type FallbackOption = z.infer<typeof fallbackOptionSchema>;

export const pickupSchema = z.object({
  address: z.string(),
  hours: z.array(z.object({ from: z.string(), to: z.string() })),
  note: z.string(),
  confirm_label: z.string(),
});
export type Pickup = z.infer<typeof pickupSchema>;

export const quoteSchema = z.object({
  items_total: z.number(),
  insurance_total: z.number(),
  shipping_cost: z.number().nullable(),
  shipping_provider: z.string().nullable(),
  shipping_provider_id: z.number().nullable(),
  shipping_pay_on_delivery: z.boolean(),
  shipping_options: z.array(shippingOptionSchema),
  shipping_unavailable: z.boolean(),
  shipping_message: z.string().nullable(),
  fallback_option: fallbackOptionSchema.nullable(),
  pickup: pickupSchema.nullable(),
  discount_code: z.string(),
  discount_amount: z.number(),
  total: z.number(),
});

export const discountCheckSchema = z.object({ code: z.string(), discount_amount: z.number() });

export const checkoutResultSchema = z.object({ order_number: z.string(), payment_url: z.string() });
