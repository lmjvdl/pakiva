/** Typed Google Analytics 4 (gtag) helpers. Everything is a no-op when analytics is not loaded. */

/** Must equal the GA4 property currency (USD: the property cannot use IRR). Amounts sent are Toman values, so reports show Toman numbers with a dollar sign. */
export const ANALYTICS_CURRENCY = "USD";

export interface AnalyticsItem {
  item_id: string;
  item_name: string;
  item_brand?: string;
  item_category?: string;
  item_variant?: string;
  /** Unit price in Toman. */
  price: number;
  quantity: number;
}

export type AnalyticsEvent =
  | { name: "view_item"; params: { currency: string; value: number; items: AnalyticsItem[] } }
  | { name: "add_to_cart"; params: { currency: string; value: number; items: AnalyticsItem[] } }
  | { name: "begin_checkout"; params: { currency: string; value: number; items: AnalyticsItem[] } }
  | {
      name: "purchase";
      params: { transaction_id: string; currency: string; value: number; shipping: number; items: AnalyticsItem[] };
    }
  | { name: "search"; params: { search_term: string } }
  | { name: "page_view"; params: { page_path: string; page_location: string; page_title: string } };

type GtagFn = (command: "event" | "config" | "js", ...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: GtagFn;
  }
}

/** Sends one event to GA4 when the tag is loaded. */
export function track(event: AnalyticsEvent): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", event.name, event.params);
}

export const itemsValue = (items: AnalyticsItem[]): number =>
  items.reduce((sum, item) => sum + item.price * item.quantity, 0);

/** Paths that never reach GA: admin, auth, account and payment screens. */
const PRIVATE_PREFIXES = ["/admin", "/login", "/profile", "/orders", "/tickets", "/payment", "/checkout", "/session", "/bff"];

export function isTrackedPath(pathname: string): boolean {
  return !PRIVATE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
