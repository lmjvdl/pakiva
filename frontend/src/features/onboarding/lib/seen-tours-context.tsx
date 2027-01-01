"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { adminSend } from "@/features/admin/lib/api";

/** Newest seen version per tour id. */
export type SeenTours = Record<string, number>;

interface AccountTours {
  seen: SeenTours;
  remember: (id: string, version: number) => void;
}

/** Without the provider only this browser's memory counts. */
const SeenToursContext = createContext<AccountTours>({ seen: {}, remember: () => undefined });

/** Tours the signed-in person has been shown on any device; kept with the account, so a guide appears once and never again. */
export function SeenToursProvider({ initial, children }: { initial: SeenTours; children: ReactNode }) {
  const [seen, setSeen] = useState(initial);
  const remember = useCallback((id: string, version: number) => {
    setSeen((current) => ({ ...current, [id]: version }));
    void adminSend("POST", "tours/", { tour: id, version });
  }, []);
  const value = useMemo(() => ({ seen, remember }), [seen, remember]);
  return <SeenToursContext.Provider value={value}>{children}</SeenToursContext.Provider>;
}

export const useAccountTours = (): AccountTours => useContext(SeenToursContext);
