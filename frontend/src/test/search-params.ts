import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

const replaceState = window.history.replaceState.bind(window.history);
window.history.replaceState = (...args: Parameters<History["replaceState"]>) => {
  replaceState(...args);
  listeners.forEach((notify) => notify());
};

/** Test stand-ins for the `next/navigation` hooks that follow the jsdom URL, as Next.js follows native history calls. */
export const useSearchParams = () => new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search));
export const usePathname = () => useSyncExternalStore(subscribe, () => window.location.pathname);
