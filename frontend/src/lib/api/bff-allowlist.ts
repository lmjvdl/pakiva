/** Backend path prefixes the browser may reach through the authenticated `/bff` proxy. */
export const BFF_ALLOWED_PREFIXES = [
  "cart/", "accounts/addresses", "accounts/me", "shop/", "support/", "reviews/", "qa/", "comments/", "surveys/", "feedback/", "returns/", "buyer-photos/", "alerts/", "marketing/",
];

/** Paths that work without a session (no token renewal is attempted for them). */
export const BFF_PUBLIC_PATHS = ["cart/guest-preview/", "marketing/unsubscribe/"];

export const isAllowedBffPath = (path: string): boolean =>
  !path.includes("..") && BFF_ALLOWED_PREFIXES.some((prefix) => path.startsWith(prefix));
