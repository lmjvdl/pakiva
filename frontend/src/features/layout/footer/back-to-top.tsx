"use client";

import { ArrowUp } from "lucide-react";

/** Scrolls smoothly to the top (instant when the user prefers reduced motion). */
export function BackToTop() {
  const scroll = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <button
      type="button"
      onClick={scroll}
      className="transition-smooth flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs text-fg-muted hover:-translate-y-0.5 hover:border-primary hover:text-primary-ink"
    >
      <ArrowUp className="size-4" />
      بازگشت به بالا
    </button>
  );
}
