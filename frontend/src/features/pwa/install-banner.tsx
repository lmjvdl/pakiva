"use client";

import { Download, Share, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PwaBanner } from "@/features/pwa/pwa-banner";
import { useInstallPrompt } from "@/features/pwa/use-install-prompt";

/** Invites the visitor to add the shop to their home screen. */
export function InstallBanner() {
  const { mode, install, dismiss } = useInstallPrompt();
  if (!mode) return null;
  const Icon = mode === "native" ? Download : Share;
  return (
    <PwaBanner>
      <Icon className="text-primary-ink size-5 shrink-0" />
      <p className="flex-1 leading-6">
        {mode === "native"
          ? "هوم‌پلاس را نصب کنید تا سریع‌تر و بدون مرورگر به فروشگاه برسید."
          : "برای نصب، دکمه اشتراک‌گذاری را بزنید و «افزودن به صفحه اصلی» را انتخاب کنید."}
      </p>
      {mode === "native" && (
        <Button className="h-9 px-4" onClick={install}>
          نصب
        </Button>
      )}
      <button type="button" onClick={dismiss} aria-label="بستن" className="text-fg-muted p-1">
        <X className="size-4" />
      </button>
    </PwaBanner>
  );
}
