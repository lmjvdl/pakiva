"use client";

import { useEffect } from "react";

import { currentInset, KEYBOARD_SAFE_ATTRIBUTE } from "@/lib/use-keyboard-inset";
import { isTextEntry } from "@/features/layout/use-text-input-focus";

/** Distance in px kept between the focused field and the keyboard. */
const KEYBOARD_GAP_PX = 16;
/** Wait for the keyboard animation before measuring. */
const KEYBOARD_SETTLE_MS = 300;

/** True only while an on-screen keyboard is open and covers a field that fits above it; taller ones (editors) follow their own caret. */
function hiddenByKeyboard(field: HTMLElement): boolean {
  const viewport = window.visualViewport;
  if (!viewport || currentInset() === 0) return false;
  const { bottom, height } = field.getBoundingClientRect();
  return height < viewport.height - 2 * KEYBOARD_GAP_PX && bottom > viewport.offsetTop + viewport.height - KEYBOARD_GAP_PX;
}

/** Scrolls the focused text field into view when the mobile keyboard would cover it. Renders nothing. */
export function KeepFocusedFieldVisible() {
  useEffect(() => {
    const viewport = window.visualViewport;
    let timer: number | undefined;
    const reveal = () => {
      const field = document.activeElement;
      if (!(field instanceof HTMLElement) || !isTextEntry(field) || field.closest(`[${KEYBOARD_SAFE_ATTRIBUTE}]`)) return;
      if (hiddenByKeyboard(field)) field.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(reveal, KEYBOARD_SETTLE_MS);
    };
    document.addEventListener("focusin", schedule);
    viewport?.addEventListener("resize", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("focusin", schedule);
      viewport?.removeEventListener("resize", schedule);
    };
  }, []);
  return null;
}
