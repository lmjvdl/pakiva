import { z } from "zod";

export const brandMiniSchema = z.object({
  id: z.number(),
  name: z.string(),
  slug: z.string(),
  icon: z.string().nullable(),
});

export const brandSchema = brandMiniSchema.extend({
  english_name: z.string(),
  description: z.string(),
  meta_title: z.string(),
  meta_description: z.string(),
});

export const categoryMiniSchema = z.object({ id: z.number(), name: z.string(), slug: z.string() });

export interface CategoryNode {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
  image: string | null;
  depth: number;
  children: CategoryNode[];
}

export const categoryNodeSchema: z.ZodType<CategoryNode> = z.lazy(() =>
  z.object({
    id: z.number(),
    name: z.string(),
    slug: z.string(),
    icon: z.string().nullable(),
    image: z.string().nullable(),
    depth: z.number(),
    children: z.array(categoryNodeSchema),
  }),
);

export const colorSwatchSchema = z.object({ name: z.string(), hex_code: z.string() });

/** Buying on credit through one gateway: what is paid now and every month (Toman). */
export const installmentOfferSchema = z.object({
  gateway: z.string(), kind: z.string(), icon: z.string().default(""), down_payment: z.number(), monthly: z.number(), months: z.number(), total: z.number(),
});
export type InstallmentOffer = z.infer<typeof installmentOfferSchema>;

export const productVariantSchema = z.object({
  id: z.number(),
  option_name: z.string().default(""),
  /** Color name and code; both empty for a unit without a color. */
  name: z.string(),
  hex_code: z.string(),
  stock: z.number(),
  in_stock: z.boolean(),
  price: z.number(),
  final_price: z.number(),
  installments: z.array(installmentOfferSchema).default([]),
});

export const productListItemSchema = z.object({
  id: z.number(),
  title: z.string(),
  slug: z.string(),
  /** Null for a product without a brand. */
  brand: brandMiniSchema.nullable(),
  category: categoryMiniSchema,
  cover: z.string().nullable(),
  price: z.number(),
  final_price: z.number(),
  discount_percent: z.number(),
  has_discount: z.boolean(),
  discount_ends_at: z.string().nullable(),
  in_stock: z.boolean(),
  sold_count: z.number(),
  colors: z.array(colorSwatchSchema),
  /** Names of the varieties in stock and what they are called (size, capacity, ...). */
  options: z.array(z.string()).default([]),
  option_title: z.string().default(""),
  has_variants: z.boolean().default(false),
  min_price: z.number(),
  min_final_price: z.number(),
  price_varies: z.boolean(),
  installments: z.array(installmentOfferSchema).default([]),
});

/** Gallery image groups managed by staff (buyer photos are a separate, moderated source). */
export const productImageKindSchema = z.enum(["journal", "store"]);
export type ProductImageKind = z.infer<typeof productImageKindSchema>;

export const productDetailSchema = productListItemSchema.extend({
  sku: z.string(),
  short_description: z.string(),
  description: z.string(),
  insurance_cost: z.number(),
  is_returnable: z.boolean(),
  warranty_months: z.number(),
  warranty_info: z.string(),
  special_shipping: z.object({ title: z.string(), note: z.string(), needs_coordination: z.boolean() }).nullable(),
  stock: z.number(),
  variants: z.array(productVariantSchema),
  images: z.array(z.object({ id: z.number(), image: z.string(), kind: productImageKindSchema, alt: z.string(), sort_order: z.number() })),
  attributes: z.array(
    z.object({
      name: z.string(),
      slug: z.string(),
      unit: z.string(),
      value: z.union([z.string(), z.number(), z.boolean(), z.null()]),
    }),
  ),
  breadcrumbs: z.array(z.object({ name: z.string(), slug: z.string() })),
  meta_title: z.string(),
  meta_description: z.string(),
});

export const paginatedSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    count: z.number(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    results: z.array(item),
  });

const rangeSchema = z.object({ min: z.number().nullable(), max: z.number().nullable() });

export const facetsSchema = z.object({
  price: rangeSchema,
  brands: z.array(brandMiniSchema.extend({ count: z.number() })),
  colors: z.array(z.object({ id: z.number(), name: z.string(), hex_code: z.string(), count: z.number() })).default([]),
  attributes: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      kind: z.enum(["text", "number", "boolean", "choice"]),
      unit: z.string(),
      options: z.array(z.object({ value: z.string(), count: z.number() })).optional(),
      range: rangeSchema.optional(),
      /** Products that have a yes/no attribute. */
      count: z.number().optional(),
    }),
  ),
});

export type BrandMini = z.infer<typeof brandMiniSchema>;
export type Brand = z.infer<typeof brandSchema>;
export type ProductListItem = z.infer<typeof productListItemSchema>;
export type ProductVariant = z.infer<typeof productVariantSchema>;
export type ProductDetail = z.infer<typeof productDetailSchema>;
export type Facets = z.infer<typeof facetsSchema>;
export type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] };
