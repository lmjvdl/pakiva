"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/cn";
import { placeTooltip, type TooltipPlacement } from "@/lib/tooltip-position";

/** Anything inside an element marked `data-actions` that is a button or link, or any element with `data-tooltip`. */
const TARGET = "[data-tooltip], [data-actions] :is(button, a)";
const SHOW_DELAY_MS = 150;

interface Active {
  target: HTMLElement;
  text: string;
}

const nameOf = (target: HTMLElement): string =>
  (target.dataset.tooltip ?? target.getAttribute("aria-label") ?? target.textContent ?? "").trim();

const targetOf = (node: EventTarget | null): HTMLElement | null =>
  node instanceof Element ? node.closest<HTMLElement>(TARGET) : null;

function Bubble({ active }: { active: Active }) {
  const ref = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<TooltipPlacement | null>(null);

  useLayoutEffect(() => {
    const bubble = ref.current;
    if (!bubble) return;
    const anchor = active.target.getBoundingClientRect();
    setPlacement(placeTooltip(anchor, { width: bubble.offsetWidth, height: bubble.offsetHeight }, document.documentElement.clientWidth));
  }, [active]);

  return createPortal(
    <div
      ref={ref}
      role="tooltip"
      style={{ left: placement?.left ?? 0, top: placement?.top ?? 0, visibility: placement ? "visible" : "hidden" }}
      className={cn("pointer-events-none fixed z-[70] w-max max-w-64 rounded-lg bg-fg px-2.5 py-1.5 text-xs font-medium leading-5 text-surface shadow-card", placement?.side === "bottom" ? "animate-tooltip-in-below" : "animate-tooltip-in")}
    >
      {active.text}
      <span
        aria-hidden
        style={{ left: placement?.arrowLeft ?? 0 }}
        className={cn("absolute size-2 -translate-x-1/2 rotate-45 bg-fg", placement?.side === "bottom" ? "-top-1" : "-bottom-1")}
      />
    </div>,
    document.body,
  );
}

/**
 * One tooltip for a whole screen: hovering (mouse/pen) or keyboard-focusing an action button or link inside a `data-actions`
 * container, or any `data-tooltip` element, shows its name above it. Touch screens never show it.
 */
export function TooltipHost({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<Active | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const hide = useCallback(() => {
    window.clearTimeout(timer.current);
    setActive(null);
  }, []);
  const show = useCallback((target: HTMLElement, delay: number) => {
    const text = nameOf(target);
    window.clearTimeout(timer.current);
    if (!text) return;
    timer.current = window.setTimeout(() => setActive({ target, text }), delay);
  }, []);

  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && hide();
    window.addEventListener("scroll", hide, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [active, hide]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onPointerOver = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const target = targetOf(event.target);
    if (target) show(target, SHOW_DELAY_MS);
  };
  const onPointerOut = (event: PointerEvent) => {
    const target = targetOf(event.target);
    if (target && !target.contains(event.relatedTarget as Node | null)) hide();
  };
  const onFocus = (event: FocusEvent) => {
    const target = targetOf(event.target);
    if (target?.matches(":focus-visible")) show(target, 0);
  };

  return (
    <div className="contents" onPointerOver={onPointerOver} onPointerOut={onPointerOut} onPointerDown={hide} onFocus={onFocus} onBlur={hide}>
      {children}
      {active && <Bubble active={active} />}
    </div>
  );
}
