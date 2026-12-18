"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/cn";
import { useAnchorPosition } from "@/lib/use-anchor-position";
import { KEYBOARD_SAFE_ATTRIBUTE, keyboardSheetStyle, useKeyboardInset } from "@/lib/use-keyboard-inset";
import { useMediaQuery } from "@/lib/use-media-query";

interface PopoverProps {
  open: boolean;
  onClose: () => void;
  /** Element the popover is anchored to (desktop) and that counts as "inside" for outside clicks. */
  anchorRef: RefObject<HTMLElement | null>;
  label: string;
  children: ReactNode;
  /** Fixed desktop width in px; omit to match the anchor width. */
  width?: number;
}

/** Anchored popover on desktop, bottom sheet on mobile. Esc and outside click close it; focus moves in on open. */
export function Popover({ open, onClose, anchorRef, label, children, width }: PopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const desktop = useMediaQuery("(min-width: 640px)");
  const position = useAnchorPosition(anchorRef, open, desktop, width);
  const keyboardInset = useKeyboardInset();

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus({ preventScroll: true });
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !anchorRef.current?.contains(target)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    if (!desktop) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, desktop, onClose, anchorRef]);

  if (!open) return null;
  return createPortal(
    <>
      {!desktop && <div aria-hidden className="fixed inset-0 z-50 animate-fade-up bg-scrim backdrop-blur-sm" />}
      <div
        ref={panelRef}
        role="dialog"
        aria-label={label}
        tabIndex={-1}
        style={desktop ? position : keyboardSheetStyle(keyboardInset)}
        {...{ [KEYBOARD_SAFE_ATTRIBUTE]: "" }}
        className={cn(
          "animate-fade-up fixed z-50 flex flex-col overflow-y-auto overflow-x-hidden border border-border bg-surface-raised shadow-card outline-none",
          desktop ? "rounded-2xl" : "inset-x-0 bottom-0 max-h-[90dvh] rounded-t-3xl pb-[env(safe-area-inset-bottom)]",
        )}
      >
        {!desktop && (
          <header className="flex items-center justify-between px-4 pt-3">
            <h2 className="font-bold">{label}</h2>
            <button type="button" aria-label="بستن" onClick={onClose} className="grid size-11 place-items-center rounded-full hover:bg-surface-sunken"><X className="size-5" /></button>
          </header>
        )}
        {children}
      </div>
    </>,
    document.body,
  );
}
