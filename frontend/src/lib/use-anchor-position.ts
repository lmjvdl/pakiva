import { useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";

const GAP = 6;
const EDGE = 8;
const MIN_WIDTH = 224;
const IDEAL_HEIGHT = 320;

/**
 * Fixed position under (or above, when cramped) the anchor; follows scroll and resize while open.
 * Without `fixedWidth` the panel matches the anchor width; with it the panel keeps that width, aligned to the anchor's end edge (RTL).
 */
export function useAnchorPosition(anchor: RefObject<HTMLElement | null>, open: boolean, enabled: boolean, fixedWidth?: number): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>({});
  useLayoutEffect(() => {
    if (!open || !enabled) return;
    const place = () => {
      const el = anchor.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const width = Math.min(fixedWidth ?? Math.max(rect.width, MIN_WIDTH), window.innerWidth - EDGE * 2);
      const preferred = fixedWidth === undefined ? rect.left : rect.right - width;
      const left = Math.min(Math.max(preferred, EDGE), window.innerWidth - width - EDGE);
      const below = window.innerHeight - rect.bottom - GAP - EDGE;
      const above = rect.top - GAP - EDGE;
      const up = below < IDEAL_HEIGHT && above > below;
      const room = Math.max(160, up ? above : below);
      setStyle(up
        ? { left, width, bottom: window.innerHeight - rect.top + GAP, maxHeight: room }
        : { left, width, top: rect.bottom + GAP, maxHeight: room });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [anchor, open, enabled, fixedWidth]);
  return style;
}
