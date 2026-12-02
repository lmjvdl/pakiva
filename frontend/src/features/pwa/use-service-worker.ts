"use client";

import { useCallback, useEffect, useState } from "react";

interface ServiceWorkerState {
  /** A new version finished installing and is waiting for the user to apply it. */
  updateReady: boolean;
  applyUpdate: () => void;
}

/** Registers /sw.js (production only) and exposes a user-controlled update flow. */
export function useServiceWorker(): ServiceWorkerState {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    const watch = (registration: ServiceWorkerRegistration) => {
      if (registration.waiting && navigator.serviceWorker.controller) setWaiting(registration.waiting);
      registration.addEventListener("updatefound", () => {
        const incoming = registration.installing;
        incoming?.addEventListener("statechange", () => {
          if (incoming.state === "installed" && navigator.serviceWorker.controller && !cancelled) setWaiting(incoming);
        });
      });
    };
    const onFocus = () => void navigator.serviceWorker.getRegistration().then((registration) => registration?.update());
    const onControllerChange = () => window.location.reload();

    void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).then(watch);
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const applyUpdate = useCallback(() => waiting?.postMessage({ type: "SKIP_WAITING" }), [waiting]);
  return { updateReady: waiting !== null, applyUpdate };
}
