"use client";

import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";

const SCROLL_THRESHOLD = 8;

/** Sticky header that is see-through at the top of the page and turns into frosted glass once scrolled. */
export function ScrollGlassHeader({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <header
      className={cn(
        "transition-smooth sticky top-0 z-30 border-b",
        scrolled ? "border-border bg-glass backdrop-blur-xl" : "border-transparent bg-transparent lg:border-border lg:bg-glass lg:backdrop-blur-xl",
      )}
    >
      {children}
    </header>
  );
}
