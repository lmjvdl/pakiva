interface CspOptions {
  nonce: string;
  isDev: boolean;
  apiOrigin: string;
  mediaOrigin: string;
  /** Only when the site itself is served over HTTPS (otherwise local http assets would break). */
  upgradeInsecure: boolean;
  /** Allow Google Analytics 4 (tag script, collection endpoints, pixels). */
  analytics?: boolean;
}

const ANALYTICS_SCRIPT = ["https://www.googletagmanager.com"];
const ANALYTICS_CONNECT = [
  "https://www.google-analytics.com",
  "https://*.google-analytics.com",
  "https://*.analytics.google.com",
  "https://www.googletagmanager.com",
];

/** Content-Security-Policy with a per-request nonce (strict-dynamic for scripts). */
export function buildCsp({ nonce, isDev, apiOrigin, mediaOrigin, upgradeInsecure, analytics = false }: CspOptions): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(analytics ? ANALYTICS_SCRIPT : []), ...(isDev ? ["'unsafe-eval'"] : [])],
    // Styles stay permissive: Sonner, Embla and React style props inject inline styles; scripts remain strictly nonce-based.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", "https:", mediaOrigin],
    "font-src": ["'self'"],
    "connect-src": ["'self'", apiOrigin, ...(analytics ? ANALYTICS_CONNECT : []), ...(isDev ? ["ws:", "wss:"] : [])],
    "worker-src": ["'self'"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const body = Object.entries(directives).map(([name, values]) => `${name} ${[...new Set(values)].join(" ")}`);
  if (!isDev && upgradeInsecure) body.push("upgrade-insecure-requests");
  return body.join("; ");
}

export const originOf = (url: string): string => new URL(url).origin;
