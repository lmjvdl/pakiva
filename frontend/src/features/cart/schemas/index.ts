import { z } from "zod";

import { productListItemSchema } from "@/features/catalog/schemas";

export const cartLineSchema = z.object({
  product_id: z.number(),
  variant_id: z.number().nullable(),
  variant: z.object({ id: z.number(), option_name: z.string().default(""), name: z.string(), hex_code: z.string() }).nullable(),
  available: z.boolean(),
  product: productListItemSchema.optional(),
  quantity: z.number().optional(),
  unit_price: z.number().optional(),
  unit_original_price: z.number().optional(),
  insurance_cost: z.number().optional(),
  line_total: z.number().optional(),
  line_insurance: z.number().optional(),
  max_quantity: z.number().optional(),
});

export const cartSchema = z.object({
  items: z.array(cartLineSchema),
  items_count: z.number(),
  items_total: z.number(),
  insurance_total: z.number(),
  total: z.number(),
  weight_grams: z.number(),
});

export type Cart = z.infer<typeof cartSchema>;
export type CartLine = z.infer<typeof cartLineSchema>;

export const emptyCart: Cart = { items: [], items_count: 0, items_total: 0, insurance_total: 0, total: 0, weight_grams: 0 };
