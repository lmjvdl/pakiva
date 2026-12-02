import { z } from "zod";

export const GUEST_CART_KEY = "guest_cart";

const guestItemSchema = z.object({
  product_id: z.number().int().positive(),
  variant_id: z.number().int().positive().nullable().default(null),
  quantity: z.number().int().min(1).max(100),
});
const guestCartSchema = z.array(guestItemSchema);

export type GuestItem = z.infer<typeof guestItemSchema>;

/** Parse stored guest items; corrupted storage yields an empty cart. */
export function parseGuestItems(raw: string | null): GuestItem[] {
  if (!raw) return [];
  try {
    const parsed = guestCartSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

const sameLine = (item: GuestItem, productId: number, variantId: number | null): boolean =>
  item.product_id === productId && item.variant_id === variantId;

/** Set a line's quantity in place (0 removes it); a line is a product plus its chosen color, and existing lines keep their position. */
export function setGuestQuantity(items: GuestItem[], productId: number, variantId: number | null, quantity: number): GuestItem[] {
  const capped = Math.min(quantity, 100);
  if (quantity <= 0) return items.filter((item) => !sameLine(item, productId, variantId));
  if (items.some((item) => sameLine(item, productId, variantId))) {
    return items.map((item) => (sameLine(item, productId, variantId) ? { ...item, quantity: capped } : item));
  }
  return [...items, { product_id: productId, variant_id: variantId, quantity: capped }];
}

export function addGuestItem(items: GuestItem[], productId: number, variantId: number | null, quantity: number): GuestItem[] {
  const existing = items.find((item) => sameLine(item, productId, variantId))?.quantity ?? 0;
  return setGuestQuantity(items, productId, variantId, existing + quantity);
}

export const loadGuestItems = (): GuestItem[] => parseGuestItems(localStorage.getItem(GUEST_CART_KEY));
export const saveGuestItems = (items: GuestItem[]): void => localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
export const clearGuestItems = (): void => localStorage.removeItem(GUEST_CART_KEY);
