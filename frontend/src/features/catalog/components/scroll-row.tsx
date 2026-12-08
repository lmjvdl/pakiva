"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";

const EDGE_TOLERANCE = 2;
const SCROLL_RATIO = 0.8;

interface ScrollRowProps {
  label: string;
  children: ReactNode;
}

/** Horizontal scroller (RTL-aware) with desktop arrow buttons that appear only when content overflows. */
export function ScrollRow({ label, children }: ScrollRowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);

  const update = useCallback(() => {
    const node = ref.current;
    if (!node) return;
    const travelled = Math.abs(node.scrollLeft);
    const max = node.scrollWidth - node.clientWidth;
    setCanGoBack(travelled > EDGE_TOLERANCE);
    setCanGoForward(travelled < max - EDGE_TOLERANCE);
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [update]);

  function scroll(direction: 1 | -1) {
    const node = ref.current;
    if (!node) return;
    const rtl = getComputedStyle(node).direction === "rtl";
    node.scrollBy({ left: direction * (rtl ? -1 : 1) * node.clientWidth * SCROLL_RATIO, behavior: "smooth" });
  }

  const arrow =
    "transition-smooth absolute top-1/2 z-10 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface-raised shadow-md hover:border-primary hover:text-primary-ink lg:flex";

  return (
    <div className="relative">
      <div
        ref={ref}
        role="region"
        aria-label={label}
        onScroll={update}
        className="flex snap-x gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      <button
        type="button"
        aria-label={strings.previous}
        onClick={() => scroll(-1)}
        tabIndex={canGoBack ? 0 : -1}
        className={cn(arrow, "start-0", !canGoBack && "pointer-events-none opacity-0")}
      >
        <ChevronRight className="size-5" aria-hidden />
      </button>
      <button
        type="button"
        aria-label={strings.next}
        onClick={() => scroll(1)}
        tabIndex={canGoForward ? 0 : -1}
        className={cn(arrow, "end-0", !canGoForward && "pointer-events-none opacity-0")}
      >
        <ChevronLeft className="size-5" aria-hidden />
      </button>
    </div>
  );
}
