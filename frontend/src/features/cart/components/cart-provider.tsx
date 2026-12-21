"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { notify, requestJson } from "@/lib/api/client";
import { publicEnv } from "@/lib/env/public";
import {
  addGuestItem, loadGuestItems, saveGuestItems, setGuestQuantity,
} from "@/features/cart/lib/guest-cart";
import { cartSchema, emptyCart, type Cart, type CartLine } from "@/features/cart/schemas";

interface CartContextValue {
  cart: Cart;
  loading: boolean;
  authenticated: boolean;
  add: (productId: number, variantId: number | null, quantity?: number) => Promise<void>;
  setQuantity: (productId: number, variantId: number | null, quantity: number) => Promise<void>;
  quantityOf: (productId: number, variantId: number | null) => number;
  reload: () => Promise<void>;
  /** The line the shopper just added (null once dismissed); drives the "continue to checkout" prompt. */
  justAdded: CartLine | null;
  dismissJustAdded: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}

/** Cart state: server cart for signed-in users, localStorage + price preview for guests. */
export function CartProvider({ authenticated, children }: { authenticated: boolean; children: ReactNode }) {
  const [cart, setCart] = useState<Cart>(emptyCart);
  const [loading, setLoading] = useState(true);
  const [justAdded, setJustAdded] = useState<CartLine | null>(null);

  const announceAdded = useCallback((next: Cart, productId: number, variantId: number | null) => {
    setCart(next);
    setJustAdded(next.items.find((line) => line.product_id === productId && line.variant_id === variantId) ?? null);
  }, []);

  const previewGuest = useCallback(async (): Promise<Cart> => {
    const items = loadGuestItems();
    if (items.length === 0) return emptyCart;
    const result = await requestJson({
      method: "POST", path: "/cart/guest-preview/", body: { items }, schema: cartSchema, base: publicEnv.NEXT_PUBLIC_API_URL,
    });
    return result.ok ? result.data : emptyCart;
  }, []);

  const load = useCallback(async (): Promise<Cart> => {
    if (!authenticated) return previewGuest();
    const result = await requestJson({ method: "GET", path: "/cart/", schema: cartSchema });
    return result.ok ? result.data : emptyCart;
  }, [authenticated, previewGuest]);

  const reload = useCallback(async () => {
    setCart(await load());
    setLoading(false);
  }, [load]);

  useEffect(() => {
    let active = true;
    void load().then((next) => {
      if (!active) return;
      setCart(next);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [load]);

  const setQuantity = useCallback(
    async (productId: number, variantId: number | null, quantity: number) => {
      if (authenticated) {
        const result = await requestJson({
          method: "PATCH", path: `/cart/items/${productId}/`, body: { variant_id: variantId, quantity }, schema: cartSchema,
        });
        notify(result);
        if (result.ok) setCart(result.data);
        return;
      }
      saveGuestItems(setGuestQuantity(loadGuestItems(), productId, variantId, quantity));
      setCart(await previewGuest());
    },
    [authenticated, previewGuest],
  );

  const add = useCallback(
    async (productId: number, variantId: number | null, quantity = 1) => {
      if (authenticated) {
        const result = await requestJson({
          method: "POST", path: "/cart/items/", body: { product_id: productId, variant_id: variantId, quantity }, schema: cartSchema,
        });
        if (result.ok) announceAdded(result.data, productId, variantId);
        else notify(result);
        return;
      }
      saveGuestItems(addGuestItem(loadGuestItems(), productId, variantId, quantity));
      const preview = await requestJson({
        method: "POST", path: "/cart/guest-preview/", body: { items: loadGuestItems() }, schema: cartSchema,
        base: publicEnv.NEXT_PUBLIC_API_URL,
      });
      if (preview.ok) announceAdded(preview.data, productId, variantId);
      else notify(preview);
    },
    [authenticated, announceAdded],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      cart, loading, authenticated, add, setQuantity, reload, justAdded, dismissJustAdded: () => setJustAdded(null),
      quantityOf: (id, variantId) => cart.items.find((line) => line.product_id === id && line.variant_id === variantId)?.quantity ?? 0,
    }),
    [cart, loading, authenticated, add, setQuantity, reload, justAdded],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
