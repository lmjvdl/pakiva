"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";

import { Popover } from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { readPreference, setPreference, subscribeToTheme, type ThemePreference } from "@/lib/theme";
import { strings } from "@/lib/strings";

const MENU_WIDTH = 192;

const options: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "system", label: "هماهنگ با سیستم", icon: Monitor },
  { value: "light", label: "روشن", icon: Sun },
  { value: "dark", label: "تیره", icon: Moon },
];

/**
 * Theme menu: follows the visitor's OS by default; choosing light/dark persists, "system" returns to automatic.
 * Opens as an anchored popover on desktop and as a bottom sheet on mobile, so it can never be clipped or run off-screen.
 */
export function ThemeToggle() {
  const preference = useSyncExternalStore(subscribeToTheme, readPreference, (): ThemePreference => "system");
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);

  return (
    <div ref={anchor} className="relative">
      <button
        type="button"
        aria-label={strings.toggleTheme}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="transition-smooth flex size-11 items-center justify-center rounded-full hover:bg-surface-sunken active:scale-90"
      >
        <Sun className="size-5 dark:hidden" />
        <Moon className="hidden size-5 dark:block" />
      </button>
      <Popover open={open} onClose={close} anchorRef={anchor} label={strings.toggleTheme} width={MENU_WIDTH}>
        <div role="menu" className="flex flex-col gap-1 p-2">
          {options.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              role="menuitemradio"
              aria-checked={preference === value}
              onClick={() => {
                setPreference(value);
                close();
              }}
              className={cn(
                "transition-smooth flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-sm hover:bg-surface-sunken sm:min-h-10",
                preference === value && "bg-primary-soft font-medium text-primary-ink",
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
      </Popover>
    </div>
  );
}
