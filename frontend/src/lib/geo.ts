const COUNTRY_HEADERS = ["ar-real-country", "cf-ipcountry", "x-vercel-ip-country", "x-country-code"] as const;
const UNKNOWN = new Set(["", "XX"]);

/**
 * True only when the CDN reports a known, non-Iranian country for the visitor.
 * A missing or unknown header never triggers the notice (no false positives).
 */
export function isOutsideIran(headers: Pick<Headers, "get">): boolean {
  for (const name of COUNTRY_HEADERS) {
    const code = headers.get(name)?.trim().toUpperCase() ?? "";
    if (/^[A-Z0-9]{2}$/.test(code) && !UNKNOWN.has(code)) return code !== "IR";
  }
  return false;
}
