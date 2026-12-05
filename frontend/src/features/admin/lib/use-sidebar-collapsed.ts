import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "admin-sidebar-collapsed";
const listeners = new Set<() => void>();

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};
const read = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

/** Desktop sidebar collapsed state, remembered across visits. */
export function useSidebarCollapsed(): [boolean, () => void] {
  const collapsed = useSyncExternalStore(subscribe, read, () => false);
  const toggle = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, read() ? "0" : "1");
    } catch {
      return;
    }
    listeners.forEach((notify) => notify());
  }, []);
  return [collapsed, toggle];
}
