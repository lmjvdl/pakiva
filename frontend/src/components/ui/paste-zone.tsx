"use client";

import { ClipboardPaste } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import { addToInput, imagesFromClipboard, imagesFromPaste } from "@/lib/paste-files";

const zones = new Set<HTMLElement>();

/** Where a paste goes: the zone with the focus or under the pointer, else the first one on screen (inside the open dialog, if any). */
function targetZone(): HTMLElement | undefined {
  const all = [...zones].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  const inDialog = all.filter((zone) => zone.closest("[role=dialog]"));
  const open = inDialog.length > 0 ? inDialog : all;
  return open.find((zone) => zone.contains(document.activeElement)) ?? open.find((zone) => zone.matches(":hover")) ?? open[0];
}

const inputOf = (zone: HTMLElement) => zone.querySelector<HTMLInputElement>("input[type=file]");

function onPaste(event: ClipboardEvent) {
  const files = imagesFromPaste(event);
  const input = files.length > 0 ? inputOf(targetZone() ?? document.body) : null;
  if (input && addToInput(input, files)) event.preventDefault();
}

interface PasteZoneProps {
  /** Must contain the file input that receives the pictures. */
  children: ReactNode;
  className?: string;
  /** Hide the button where Ctrl+V alone is enough or space is short. */
  button?: boolean;
}

/** Lets a copied picture be pasted into the file input inside it, with Ctrl/Cmd+V or, on touch screens, the button. */
export function PasteZone({ children, className, button = true }: PasteZoneProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    const zone = ref.current;
    if (!zone) return;
    if (zones.size === 0) document.addEventListener("paste", onPaste);
    zones.add(zone);
    return () => {
      zones.delete(zone);
      if (zones.size === 0) document.removeEventListener("paste", onPaste);
    };
  }, []);

  const pasteFromButton = async () => {
    const files = await imagesFromClipboard();
    const input = ref.current && inputOf(ref.current);
    setEmpty(!input || !addToInput(input, files ?? []));
  };

  return (
    <div ref={ref} className={cn("min-w-0", className)}>
      {children}
      {button && (
        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-fg-muted">
          <button type="button" onClick={() => void pasteFromButton()} className="transition-smooth inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-primary-ink hover:bg-primary-soft">
            <ClipboardPaste aria-hidden className="size-4" />چسباندن تصویر
          </button>
          <span role="status">{empty ? "تصویری برای چسباندن پیدا نشد؛ اول تصویر را کپی کنید." : <span className="max-sm:hidden" dir="ltr">Ctrl + V</span>}</span>
        </div>
      )}
    </div>
  );
}
