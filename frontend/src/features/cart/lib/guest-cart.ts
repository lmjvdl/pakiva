import { z } from "zod";

export const GUEST_CART_KEY = "guest_cart";

const guestItemSchema = z.object({ product_id: z.number().int().positive(), quantity: z.number().int().min(1).max(100) });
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

/** Set a line's quantity in place (0 removes it); existing lines keep their position so the cart never reshuffles. */
export function setGuestQuantity(items: GuestItem[], productId: number, quantity: number): GuestItem[] {
  const capped = Math.min(quantity, 100);
  if (quantity <= 0) return items.filter((item) => item.product_id !== productId);
  if (items.some((item) => item.product_id === productId)) {
    return items.map((item) => (item.product_id === productId ? { ...item, quantity: capped } : item));
  }
  return [...items, { product_id: productId, quantity: capped }];
}

export function addGuestItem(items: GuestItem[], productId: number, quantity: number): GuestItem[] {
  const existing = items.find((item) => item.product_id === productId)?.quantity ?? 0;
  return setGuestQuantity(items, productId, existing + quantity);
}

export const loadGuestItems = (): GuestItem[] => parseGuestItems(localStorage.getItem(GUEST_CART_KEY));
export const saveGuestItems = (items: GuestItem[]): void => localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
export const clearGuestItems = (): void => localStorage.removeItem(GUEST_CART_KEY);
