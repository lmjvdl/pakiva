/** Chromium's non-standard install event (not in lib.dom). */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export const INSTALL_DISMISSED_KEY = "pwa-install-dismissed-at";
export const INSTALL_SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;

export function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function isIosSafari(userAgent: string): boolean {
  return /iphone|ipad|ipod/i.test(userAgent) && !/crios|fxios|edgios/i.test(userAgent);
}

export function isSnoozed(storedAt: string | null, now: number): boolean {
  const at = Number(storedAt);
  return Number.isFinite(at) && at > 0 && now - at < INSTALL_SNOOZE_MS;
}
