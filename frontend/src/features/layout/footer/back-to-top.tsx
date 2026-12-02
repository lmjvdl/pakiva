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
      aria-label="بازگشت به بالا"
      className="transition-smooth flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary-ink hover:-translate-y-0.5"
    >
      <ArrowUp className="size-5" />
    </button>
  );
}
