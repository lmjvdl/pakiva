"use client";

import { useSyncExternalStore, type CSSProperties } from "react";

/** Marker for fixed sheets that already position themselves above the keyboard. */
export const KEYBOARD_SAFE_ATTRIBUTE = "data-keyboard-safe";

/** Smaller gaps are browser toolbars collapsing, not an on-screen keyboard. */
const MIN_KEYBOARD_PX = 80;

function subscribe(notify: () => void): () => void {
  const viewport = window.visualViewport;
  if (!viewport) return () => undefined;
  viewport.addEventListener("resize", notify);
  viewport.addEventListener("scroll", notify);
  return () => {
    viewport.removeEventListener("resize", notify);
    viewport.removeEventListener("scroll", notify);
  };
}

/** Height in px covered by the on-screen keyboard right now; 0 when it is closed. */
export function currentInset(): number {
  const viewport = window.visualViewport;
  if (!viewport) return 0;
  const covered = Math.round(window.innerHeight - viewport.height - viewport.offsetTop);
  return covered >= MIN_KEYBOARD_PX ? covered : 0;
}

/** Height in px that the on-screen keyboard covers at the bottom of the layout viewport (0 when closed). */
export function useKeyboardInset(): number {
  return useSyncExternalStore(subscribe, currentInset, () => 0);
}

/** Inline style that lifts a bottom-anchored sheet above the keyboard and keeps it inside the visible area. */
export function keyboardSheetStyle(inset: number): CSSProperties | undefined {
  if (inset === 0) return undefined;
  return { bottom: inset, maxHeight: `calc(100dvh - ${inset}px - 1rem)` };
}
