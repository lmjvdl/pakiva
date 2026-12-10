import { z } from "zod";

export const TOURS_STORAGE_KEY = "homeplus.tours.seen";

const seenSchema = z.record(z.string(), z.number());
type Seen = z.infer<typeof seenSchema>;

const listeners = new Set<() => void>();

function read(): Seen {
  try {
    const parsed = seenSchema.safeParse(JSON.parse(window.localStorage.getItem(TOURS_STORAGE_KEY) ?? "{}"));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

/** True when the user already finished or skipped this tour (at this version or a newer one). */
export function hasSeenTour(id: string, version = 1): boolean {
  return (read()[id] ?? 0) >= version;
}

/** Remember that the tour was seen so it is never shown again unprompted. */
export function markTourSeen(id: string, version = 1): void {
  try {
    window.localStorage.setItem(TOURS_STORAGE_KEY, JSON.stringify({ ...read(), [id]: version }));
  } catch {
    // Storage can be blocked (private mode); the tour then simply shows again next visit.
  }
  listeners.forEach((listener) => listener());
}

/** Forget every seen tour (used by the "show all guides again" action). */
export function resetSeenTours(): void {
  try {
    window.localStorage.removeItem(TOURS_STORAGE_KEY);
  } catch {
    // ignore
  }
  listeners.forEach((listener) => listener());
}

export function subscribeToTours(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
