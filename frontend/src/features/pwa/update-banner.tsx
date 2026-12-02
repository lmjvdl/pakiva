"use client";

import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PwaBanner } from "@/features/pwa/pwa-banner";

/** Shown when a new app version is ready; applying it reloads the page. */
export function UpdateBanner({ onApply }: { onApply: () => void }) {
  return (
    <PwaBanner>
      <RefreshCw className="text-primary-ink size-5 shrink-0" />
      <p className="flex-1 leading-6">نسخه جدید هوم‌پلاس آماده است.</p>
      <Button className="h-9 px-4" onClick={onApply}>
        به‌روزرسانی
      </Button>
    </PwaBanner>
  );
}
