import { useEffect, useState } from "react";

const DEBOUNCE_MS = 300;

/** The value once it has stopped changing for a moment (for searches sent to the server). */
export function useDebounced(value: string): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return debounced;
}
