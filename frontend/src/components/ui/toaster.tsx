"use client";

import { Toaster as SonnerToaster } from "sonner";

/** Themed toast container; message text always comes from the backend. */
export function Toaster() {
  return (
    <SonnerToaster
      position="top-center"
      dir="rtl"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 rounded-2xl border border-border bg-glass p-4 text-sm text-fg shadow-card backdrop-blur-xl",
          success: "border-success/40",
          error: "border-danger/40",
          warning: "border-warning/40",
        },
      }}
    />
  );
}
