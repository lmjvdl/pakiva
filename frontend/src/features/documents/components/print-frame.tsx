"use client";

import { Printer } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

/** A4 sheet with a toolbar that is hidden on paper. The sheet always renders black on white. */
export function PrintFrame({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="paper min-h-screen bg-surface-sunken print:bg-surface">
      <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-3 border-b-2 border-fg bg-surface px-4 py-2">
        <p className="text-sm">{hint ?? "برای ذخیره PDF، در پنجره چاپ مقصد را «Save as PDF» بگذارید."}</p>
        <Button onClick={() => window.print()}><Printer className="size-4" aria-hidden />چاپ / ذخیره PDF</Button>
      </div>
      <main className="mx-auto my-4 w-[210mm] max-w-full border-4 border-double border-fg bg-surface p-[8mm] print:m-0 print:w-full print:max-w-none print:border-4">{children}</main>
    </div>
  );
}
