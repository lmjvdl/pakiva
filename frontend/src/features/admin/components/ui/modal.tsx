"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/cn";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}

/**
 * Centered dialog with backdrop; Esc and backdrop click close it.
 * Rendered in a portal: an animated ancestor (transform) would otherwise become the containing block of `fixed`.
 */
export function Modal({ open, onClose, title, children, wide }: ModalProps) {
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
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div onClick={onClose} className="absolute inset-0 animate-fade-up bg-scrim backdrop-blur-sm" />
      <section role="dialog" aria-modal="true" aria-label={title} className={cn("animate-fade-up relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-border bg-surface-raised shadow-card sm:rounded-3xl", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}>
        <header className="flex items-center justify-between border-b border-border px-5 py-3">
          <h2 className="font-bold">{title}</h2>
          <button type="button" aria-label="بستن" onClick={onClose} className="rounded-full p-2 hover:bg-surface-sunken"><X className="size-5" /></button>
        </header>
        <div className="overflow-y-auto p-5">{children}</div>
      </section>
    </div>,
    document.body,
  );
}
