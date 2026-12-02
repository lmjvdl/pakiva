"use client";

import { InstallBanner } from "@/features/pwa/install-banner";
import { OfflineIndicator } from "@/features/pwa/offline-indicator";
import { UpdateBanner } from "@/features/pwa/update-banner";
import { useServiceWorker } from "@/features/pwa/use-service-worker";

/** Mounts every PWA concern: service worker, update prompt, install prompt and connectivity strip. */
export function PwaProvider() {
  const { updateReady, applyUpdate } = useServiceWorker();
  return (
    <>
      <OfflineIndicator />
      {updateReady ? <UpdateBanner onApply={applyUpdate} /> : <InstallBanner />}
    </>
  );
}
