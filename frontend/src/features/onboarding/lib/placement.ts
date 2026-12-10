export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Placement {
  top: number;
  left: number;
  side: "top" | "bottom";
  /** Horizontal offset of the arrow inside the popover, pointing at the target's center. */
  arrow: number;
}

const GAP = 14;
const EDGE = 12;
const ARROW_INSET = 18;

/** Place a popover under the target (above when there is no room), kept inside the viewport. */
export function computePlacement(target: Box, popover: Size, viewport: Size): Placement {
  const below = viewport.height - (target.top + target.height) - GAP - EDGE;
  const above = target.top - GAP - EDGE;
  const side = below >= popover.height || below >= above ? "bottom" : "top";
  const rawTop = side === "bottom" ? target.top + target.height + GAP : target.top - popover.height - GAP;
  const top = Math.min(Math.max(rawTop, EDGE), Math.max(EDGE, viewport.height - popover.height - EDGE));
  const center = target.left + target.width / 2;
  const left = Math.min(Math.max(center - popover.width / 2, EDGE), Math.max(EDGE, viewport.width - popover.width - EDGE));
  const arrow = Math.min(Math.max(center - left, ARROW_INSET), Math.max(ARROW_INSET, popover.width - ARROW_INSET));
  return { top, left, side, arrow };
}
