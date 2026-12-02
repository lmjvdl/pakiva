import type { ReactNode } from "react";

/** Shared glass card pinned above the content for PWA notices (update, install). */
export function PwaBanner({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="animate-fade-up fixed inset-x-4 top-[max(0.75rem,env(safe-area-inset-top))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-border bg-glass p-3 text-sm shadow-card backdrop-blur-2xl"
    >
      {children}
    </div>
  );
}
