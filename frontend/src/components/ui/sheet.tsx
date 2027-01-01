"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import { KEYBOARD_SAFE_ATTRIBUTE, keyboardSheetStyle, useKeyboardInset } from "@/lib/use-keyboard-inset";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/** Bottom sheet with backdrop; slides with transform/opacity only. */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const keyboardInset = useKeyboardInset();
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <div className={cn("fixed inset-0 z-50", !open && "pointer-events-none")} aria-hidden={!open}>
      <div
        onClick={onClose}
        className={cn("transition-smooth absolute inset-0 bg-scrim opacity-0 backdrop-blur-sm", open && "opacity-100")}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={keyboardSheetStyle(keyboardInset)}
        {...{ [KEYBOARD_SAFE_ATTRIBUTE]: "" }}
        className={cn(
          "transition-smooth absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-3xl",
          "border-t border-border bg-surface-raised shadow-card",
          open ? "translate-y-0" : "translate-y-full",
        )}
      >
        <header className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="font-bold">{title}</h2>
          <button type="button" aria-label="بستن" onClick={onClose} className="rounded-full p-2 hover:bg-surface-sunken">
            <X className="size-5" />
          </button>
        </header>
        <div className="overflow-y-auto p-4">{children}</div>
      </section>
    </div>
  );
}
