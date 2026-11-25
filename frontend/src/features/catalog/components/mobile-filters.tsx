"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { strings } from "@/lib/strings";

/** Filters trigger + sheet for small screens. */
export function MobileFilters({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <Button variant="soft" onClick={() => setOpen(true)} className="h-10">
        <SlidersHorizontal className="size-4" />
        {strings.filters}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={strings.filters}>
        {children}
      </Sheet>
    </div>
  );
}
