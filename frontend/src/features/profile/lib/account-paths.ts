/** Storefront sections that make up the customer's account panel. */
const ACCOUNT_PREFIXES = ["/profile", "/orders", "/returns", "/tickets", "/feedback", "/surveys", "/checkout"];

export function isAccountPath(pathname: string): boolean {
  return ACCOUNT_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
