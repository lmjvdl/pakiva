"use client";

import { useEffect, useState } from "react";

const NON_TEXT_INPUT_TYPES = new Set(["checkbox", "radio", "button", "submit", "reset", "file", "range", "color", "image"]);

/** True when the element opens the on-screen keyboard on touch devices. */
export function isTextEntry(element: EventTarget | null): boolean {
  if (!(element instanceof HTMLElement)) return false;
  if (element instanceof HTMLTextAreaElement) return true;
  if (element instanceof HTMLInputElement) return !NON_TEXT_INPUT_TYPES.has(element.type);
  return element.isContentEditable === true;
}

/** Tracks whether a text field is focused, i.e. the mobile keyboard is likely open. */
export function useTextInputFocus(): boolean {
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => setFocused(isTextEntry(event.target));
    const onFocusOut = (event: FocusEvent) => {
      if (!isTextEntry(event.relatedTarget)) setFocused(false);
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return focused;
}
