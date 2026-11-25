"use client";

import { Moon, Sun } from "lucide-react";

import { strings } from "@/lib/strings";

/** Toggles the dark class and persists the choice. */
export function ThemeToggle() {
  const toggle = () => {
    const dark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", dark ? "dark" : "light");
  };
  return (
    <button
      type="button"
      aria-label={strings.toggleTheme}
      onClick={toggle}
      className="transition-smooth relative flex size-10 items-center justify-center rounded-full hover:bg-surface-sunken active:scale-90"
    >
      <Sun className="size-5 dark:hidden" />
      <Moon className="hidden size-5 dark:block" />
    </button>
  );
}
