"use client";

import { ShieldOff, X } from "lucide-react";
import { useSyncExternalStore } from "react";

import { strings } from "@/lib/strings";

const STORAGE_KEY = "vpn-notice-dismissed";
const listeners = new Set<() => void>();

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};
const isDismissed = () => sessionStorage.getItem(STORAGE_KEY) === "1";

function dismiss() {
  sessionStorage.setItem(STORAGE_KEY, "1");
  listeners.forEach((notify) => notify());
}

/** Friendly, dismissible hint for visitors with a non-Iranian IP: switch the VPN off. Shown once per session. */
export function VpnNotice() {
  const dismissed = useSyncExternalStore(subscribe, isDismissed, () => true);
  if (dismissed) return null;
  return (
    <aside
      role="status"
      aria-live="polite"
      className="animate-fade-up fixed inset-x-3 bottom-24 z-40 sm:inset-x-auto sm:bottom-6 sm:start-6 sm:w-[24rem]"
    >
      <div className="relative overflow-hidden rounded-3xl border border-border bg-glass p-4 shadow-card backdrop-blur-xl">
        <div aria-hidden className="pointer-events-none absolute -top-10 -end-10 size-32 rounded-full bg-primary-soft blur-2xl" />
        <button type="button" aria-label={strings.vpnNoticeClose} onClick={dismiss} className="transition-smooth absolute end-2 top-2 z-10 grid size-9 place-items-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg">
          <X className="size-4" />
        </button>
        <div className="relative flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary-ink"><ShieldOff className="size-5" /></span>
          <div className="min-w-0 pe-7">
            <h2 className="text-sm font-black">{strings.vpnNoticeTitle}</h2>
            <p className="mt-1.5 text-xs leading-6 text-fg-muted">{strings.vpnNoticeBody}</p>
          </div>
        </div>
        <button type="button" onClick={dismiss} className="transition-smooth relative mt-3 h-11 w-full rounded-xl bg-primary text-sm font-medium text-primary-fg hover:bg-primary-strong">
          {strings.vpnNoticeAck}
        </button>
      </div>
    </aside>
  );
}
