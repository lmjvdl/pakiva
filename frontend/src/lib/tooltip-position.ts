export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TooltipPlacement {
  left: number;
  top: number;
  side: "top" | "bottom";
  /** Distance of the arrow from the bubble's left edge, so it points at the anchor's center. */
  arrowLeft: number;
}

const GAP = 10;
const EDGE = 8;
const ARROW_INSET = 12;

/** Place a bubble above its anchor (below when there is no room), centered and kept inside the viewport. */
export function placeTooltip(anchor: Box, bubble: Pick<Box, "width" | "height">, viewportWidth: number): TooltipPlacement {
  const centered = anchor.left + anchor.width / 2 - bubble.width / 2;
  const left = Math.min(Math.max(centered, EDGE), Math.max(EDGE, viewportWidth - bubble.width - EDGE));
  const fitsAbove = anchor.top - bubble.height - GAP >= EDGE;
  const side = fitsAbove ? "top" : "bottom";
  const top = fitsAbove ? anchor.top - bubble.height - GAP : anchor.top + anchor.height + GAP;
  const arrowLeft = Math.min(Math.max(anchor.left + anchor.width / 2 - left, ARROW_INSET), bubble.width - ARROW_INSET);
  return { left, top, side, arrowLeft };
}
