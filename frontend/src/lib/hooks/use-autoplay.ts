"use client";

import type { EmblaCarouselType } from "embla-carousel";
import { useEffect } from "react";

/**
 * Auto-advances an Embla carousel every `intervalMs` (wrapping back to the first slide at the end).
 * Pauses while hovered/focused/touched, when the carousel is off-screen or the tab is hidden,
 * and does nothing for visitors who prefer reduced motion.
 */
export function useAutoplay(embla: EmblaCarouselType | undefined, intervalMs: number): void {
  useEffect(() => {
    if (!embla || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = embla.rootNode();
    let interacting = false;
    let visible = true;

    const tick = () => {
      if (interacting || !visible || document.hidden) return;
      if (embla.canScrollNext()) embla.scrollNext();
      else embla.scrollTo(0);
    };
    const timer = setInterval(tick, intervalMs);

    const pause = () => { interacting = true; };
    const resume = () => { interacting = false; };
    const events: [string, () => void][] = [
      ["pointerenter", pause], ["pointerleave", resume], ["pointerdown", pause], ["pointerup", resume],
      ["pointercancel", resume], ["focusin", pause], ["focusout", resume],
    ];
    for (const [name, handler] of events) root.addEventListener(name, handler);

    const observer = typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(([entry]) => { visible = entry?.isIntersecting ?? true; }, { threshold: 0.2 });
    observer?.observe(root);

    return () => {
      clearInterval(timer);
      for (const [name, handler] of events) root.removeEventListener(name, handler);
      observer?.disconnect();
    };
  }, [embla, intervalMs]);
}
