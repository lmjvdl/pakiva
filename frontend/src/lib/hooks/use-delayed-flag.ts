import { useEffect, useState } from "react";

/** True once `activeKey` has stayed the same for `delayMs`; resets whenever the key changes or becomes null. */
export function useDelayedFlag(activeKey: string | null, delayMs: number): boolean {
  const [firedKey, setFiredKey] = useState<string | null>(null);
  useEffect(() => {
    if (activeKey === null) return;
    const timer = setTimeout(() => setFiredKey(activeKey), delayMs);
    return () => clearTimeout(timer);
  }, [activeKey, delayMs]);
  return activeKey !== null && firedKey === activeKey;
}
