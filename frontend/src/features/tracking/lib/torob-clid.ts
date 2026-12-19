export const TOROB_CLID_COOKIE = "torob_clid";
export const TOROB_CLID_HEADER = "X-Torob-Clid";
/** Torob attributes orders placed within 7 days of the click. */
export const TOROB_CLID_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

const PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/** The click id when it has a safe shape, otherwise null. */
export function parseTorobClid(raw: string | null | undefined): string | null {
  return raw && PATTERN.test(raw) ? raw : null;
}

export function torobClidCookieOptions(secure: boolean) {
  return { httpOnly: true, sameSite: "lax" as const, secure, path: "/", maxAge: TOROB_CLID_MAX_AGE_SECONDS };
}

/** Header to forward to the backend so the order can carry the click id. */
export function torobClidHeaders(raw: string | null | undefined): Record<string, string> {
  const value = parseTorobClid(raw);
  return value ? { [TOROB_CLID_HEADER]: value } : {};
}
