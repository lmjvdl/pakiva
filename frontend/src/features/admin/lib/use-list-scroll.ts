import { useLayoutEffect, useRef } from "react";

const KEY = "admin-list-scroll";
const address = () => window.location.pathname + window.location.search;

function recall(): number {
  try {
    const saved = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    const split = saved?.indexOf(" ") ?? -1;
    return saved && saved.slice(split + 1) === address() ? Number(saved.slice(0, split)) : 0;
  } catch {
    return 0;
  }
}

/**
 * Reopen a list where it was left: the rows arrive after the page does, so the browser cannot restore the position itself.
 * Only the last list is remembered, together with its page and filters. `ready` turns true once the rows are on screen.
 */
export function useListScroll(ready: boolean): void {
  const target = useRef<number | null>(null);

  useLayoutEffect(() => {
    let place = address();
    let top = window.scrollY;
    const track = () => {
      place = address();
      top = window.scrollY;
    };
    window.addEventListener("scroll", track, { passive: true });
    // A layout cleanup runs before the next page is painted, so `top` is still the list's own position.
    return () => {
      window.removeEventListener("scroll", track);
      if (top === 0) return;
      try {
        sessionStorage.setItem(KEY, `${top} ${place}`);
      } catch {
        // Storage may be blocked; the list then opens at its top.
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (!ready || target.current !== null) return;
    target.current = recall();
    if (target.current > 0) window.scrollTo({ top: target.current, behavior: "instant" });
  }, [ready]);
}
