"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { cn } from "@/lib/cn";
import { readPreference, setPreference, subscribeToTheme, type ThemePreference } from "@/lib/theme";
import { strings } from "@/lib/strings";

const options: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "system", label: "هماهنگ با سیستم", icon: Monitor },
  { value: "light", label: "روشن", icon: Sun },
  { value: "dark", label: "تیره", icon: Moon },
];

/** Theme menu: follows the visitor's OS by default; choosing light/dark persists, "system" returns to automatic. */
export function ThemeToggle() {
  const preference = useSyncExternalStore(subscribeToTheme, readPreference, (): ThemePreference => "system");
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={strings.toggleTheme}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="transition-smooth flex size-10 items-center justify-center rounded-full hover:bg-surface-sunken active:scale-90"
      >
        <Sun className="size-5 dark:hidden" />
        <Moon className="hidden size-5 dark:block" />
      </button>
      {open && (
        <div role="menu" className="animate-fade-up absolute end-0 top-full z-50 mt-2 w-48 rounded-2xl border border-border bg-surface-raised p-1.5 shadow-card">
          {options.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              role="menuitemradio"
              aria-checked={preference === value}
              onClick={() => {
                setPreference(value);
                setOpen(false);
              }}
              className={cn(
                "transition-smooth flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm hover:bg-surface-sunken",
                preference === value && "bg-primary-soft font-medium text-primary-ink",
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
