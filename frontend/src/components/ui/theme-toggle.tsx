"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import { readPreference, setPreference, subscribeToTheme, type ThemePreference } from "@/lib/theme";
import { strings } from "@/lib/strings";

/** One-tap light/dark switch. The icon is chosen by CSS (`dark:`) so it never mismatches before hydration. */
export function ThemeToggle() {
  const preference = useSyncExternalStore(subscribeToTheme, readPreference, (): ThemePreference => "light");
  return (
    <button
      type="button"
      aria-label={strings.toggleTheme}
      title={strings.toggleTheme}
      onClick={() => setPreference(preference === "dark" ? "light" : "dark")}
      className="transition-smooth flex size-11 items-center justify-center rounded-full hover:bg-surface-sunken active:scale-90"
    >
      <Sun aria-hidden className="size-5 dark:hidden" />
      <Moon aria-hidden className="hidden size-5 dark:block" />
    </button>
  );
}
