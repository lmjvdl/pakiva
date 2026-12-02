"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import {
  INSTALL_DISMISSED_KEY, isIosSafari, isSnoozed, isStandalone, type BeforeInstallPromptEvent,
} from "@/lib/pwa/install";

type InstallMode = "native" | "ios" | null;

interface InstallPrompt {
  mode: InstallMode;
  install: () => Promise<void>;
  dismiss: () => void;
}

const noSubscription = () => () => undefined;
const readSuppressed = () => isStandalone() || isSnoozed(localStorage.getItem(INSTALL_DISMISSED_KEY), Date.now());
const readIos = () => isIosSafari(navigator.userAgent);

/** Offers installation: the native prompt on Chromium, manual steps on iOS Safari; snoozed after dismissal. */
export function useInstallPrompt(): InstallPrompt {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [hiddenNow, setHiddenNow] = useState(false);
  // Browser-only facts: server snapshots keep SSR markup empty and hydration clean.
  const suppressed = useSyncExternalStore(noSubscription, readSuppressed, () => true);
  const ios = useSyncExternalStore(noSubscription, readIos, () => false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setHiddenNow(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = useCallback(() => {
    localStorage.setItem(INSTALL_DISMISSED_KEY, String(Date.now()));
    setHiddenNow(true);
  }, []);

  const install = useCallback(async () => {
    if (!event) return;
    await event.prompt();
    const { outcome } = await event.userChoice;
    setEvent(null);
    if (outcome === "dismissed") dismiss();
  }, [event, dismiss]);

  const mode: InstallMode = suppressed || hiddenNow ? null : event ? "native" : ios ? "ios" : null;
  return { mode, install, dismiss };
}
