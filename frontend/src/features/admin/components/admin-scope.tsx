"use client";

import { useEffect, type ReactNode } from "react";

/** Marks the admin area so its stronger text and border tokens apply, including to modals and menus rendered in <body>. */
export function AdminScope({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.body.classList.add("admin-scope");
    return () => document.body.classList.remove("admin-scope");
  }, []);
  return <div className="admin-scope contents">{children}</div>;
}
