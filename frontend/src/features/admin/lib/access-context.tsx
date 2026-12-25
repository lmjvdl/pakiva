"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import { accessCheck, type Can, type StaffAccess } from "@/features/admin/lib/permissions";

/** Outside the provider nothing is hidden; hiding is a courtesy, the API is what refuses. */
const AccessContext = createContext<Can>(() => true);

/** Makes the signed-in staff member's permissions available to every screen of the panel. */
export function AccessProvider({ access, children }: { access: StaffAccess; children: ReactNode }) {
  const can = useMemo(() => accessCheck(access), [access]);
  return <AccessContext.Provider value={can}>{children}</AccessContext.Provider>;
}

export const useCan = (): Can => useContext(AccessContext);
