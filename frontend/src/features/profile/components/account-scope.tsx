"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { isAccountPath } from "@/features/profile/lib/account-paths";

/** Gives the customer's account pages the stronger text and border tokens (see `.account-scope` in the theme). */
export function AccountScope() {
  const pathname = usePathname();
  const active = isAccountPath(pathname);
  useEffect(() => {
    document.body.classList.toggle("account-scope", active);
    return () => document.body.classList.remove("account-scope");
  }, [active]);
  return null;
}
