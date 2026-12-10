"use client";

import { CircleHelp } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import type { TourController } from "@/features/onboarding/hooks/use-tour";
import { computePlacement, type Box, type Placement, type Size } from "@/features/onboarding/lib/placement";

const RING_PADDING = 6;

const toBox = (rect: DOMRect): Box => ({ top: rect.top, left: rect.left, width: rect.width, height: rect.height });

/** Bring the highlighted element into view and keep a live copy of its box while the page scrolls or resizes. */
function useTargetBox(target: string | undefined): Box | null {
  const [box, setBox] = useState<Box | null>(null);
  useLayoutEffect(() => {
    const element = target ? document.querySelector(`[data-tour="${target}"]`) : null;
    if (!element) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView?.({ block: "center", behavior: reduce ? "auto" : "smooth" });
    const measure = () => setBox(toBox(element.getBoundingClientRect()));
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [target]);
  return target ? box : null;
}

function usePopoverSize() {
  const [size, setSize] = useState<Size>({ width: 320, height: 180 });
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((element: HTMLElement | null) => {
    observer.current?.disconnect();
    if (!element || typeof ResizeObserver === "undefined") return;
    observer.current = new ResizeObserver(() => setSize({ width: element.offsetWidth, height: element.offsetHeight }));
    observer.current.observe(element);
  }, []);
  return { size, ref };
}

function Arrow({ placement }: { placement: Placement }) {
  return (
    <span
      aria-hidden
      style={{ left: placement.arrow }}
      className={cn(
        "absolute size-3 -translate-x-1/2 rotate-45 border-border bg-surface-raised",
        placement.side === "bottom" ? "-top-1.5 border-s border-t" : "-bottom-1.5 border-e border-b",
      )}
    />
  );
}

/** The step popover with a highlight ring around its target. Renders nothing while the tour is closed. */
export function Tour({ tour }: { tour: TourController }) {
  const { step, active } = tour;
  const box = useTargetBox(active ? step?.target : undefined);
  const { size, ref } = usePopoverSize();
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && tour.skip();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, tour]);
  if (!active || !step || !box) return null;
  const placement = computePlacement(box, size, { width: window.innerWidth, height: window.innerHeight });
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[60]">
      <div
        aria-hidden
        style={{ top: box.top - RING_PADDING, left: box.left - RING_PADDING, width: box.width + RING_PADDING * 2, height: box.height + RING_PADDING * 2 }}
        className="absolute rounded-xl ring-2 ring-primary ring-offset-2 ring-offset-surface-raised"
      />
      <section
        ref={ref}
        role="dialog"
        aria-label={step.title}
        aria-live="polite"
        style={{ top: placement.top, left: placement.left }}
        className="animate-fade-up pointer-events-auto absolute w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-border bg-surface-raised p-4 shadow-card"
      >
        <Arrow placement={placement} />
        <p className="text-xs text-fg-muted">{formatNumber(tour.index + 1)} از {formatNumber(tour.total)}</p>
        <h3 className="mt-1 font-bold">{step.title}</h3>
        <p className="mt-1 text-sm leading-7 text-fg-muted">{step.body}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={tour.skip} className="rounded-lg px-2 py-1 text-xs text-fg-muted hover:bg-surface-sunken">رد کردن آموزش</button>
          <div className="flex gap-2">
            {tour.index > 0 && <Button variant="ghost" className="h-9 px-3" onClick={tour.back}>قبلی</Button>}
            <Button className="h-9 px-4" onClick={tour.next}>{tour.isLast ? "متوجه شدم" : "بعدی"}</Button>
          </div>
        </div>
      </section>
    </div>,
    document.body,
  );
}

/** Small "guide" button that replays the page tour on demand. */
export function TourHelpButton({ tour }: { tour: TourController }) {
  return (
    <button
      type="button"
      onClick={tour.start}
      className="transition-smooth inline-flex h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-sm text-fg-muted hover:bg-surface-sunken hover:text-fg"
    >
      <CircleHelp className="size-4" />
      راهنمای این صفحه
    </button>
  );
}
