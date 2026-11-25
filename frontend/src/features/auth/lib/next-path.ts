/** Accept only same-site relative paths for post-login redirects (blocks open redirects). */
export function safeNextPath(value: string | undefined, fallback = "/profile"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}
