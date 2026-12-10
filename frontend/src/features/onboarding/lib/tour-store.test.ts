import { beforeEach, describe, expect, it, vi } from "vitest";

import { hasSeenTour, markTourSeen, resetSeenTours, subscribeToTours, TOURS_STORAGE_KEY } from "./tour-store";

describe("tour store", () => {
  beforeEach(() => window.localStorage.clear());

  it("starts with nothing seen", () => {
    expect(hasSeenTour("inventory-stock")).toBe(false);
  });

  it("remembers a finished tour per id", () => {
    markTourSeen("inventory-stock");
    expect(hasSeenTour("inventory-stock")).toBe(true);
    expect(hasSeenTour("inventory-receipts")).toBe(false);
  });

  it("shows an updated tour again once its version is bumped", () => {
    markTourSeen("inventory-stock", 1);
    expect(hasSeenTour("inventory-stock", 1)).toBe(true);
    expect(hasSeenTour("inventory-stock", 2)).toBe(false);
    markTourSeen("inventory-stock", 2);
    expect(hasSeenTour("inventory-stock", 2)).toBe(true);
  });

  it("keeps other tours when one more is marked", () => {
    markTourSeen("a");
    markTourSeen("b");
    expect(hasSeenTour("a")).toBe(true);
    expect(hasSeenTour("b")).toBe(true);
  });

  it("treats corrupt storage as nothing seen instead of crashing", () => {
    window.localStorage.setItem(TOURS_STORAGE_KEY, "{not json");
    expect(hasSeenTour("a")).toBe(false);
    window.localStorage.setItem(TOURS_STORAGE_KEY, JSON.stringify({ a: "yes" }));
    expect(hasSeenTour("a")).toBe(false);
    markTourSeen("a");
    expect(hasSeenTour("a")).toBe(true);
  });

  it("notifies subscribers on change and stops after unsubscribe", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToTours(listener);
    markTourSeen("a");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    markTourSeen("b");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("can forget everything", () => {
    markTourSeen("a");
    resetSeenTours();
    expect(hasSeenTour("a")).toBe(false);
  });

  it("does not throw when storage is blocked", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => markTourSeen("a")).not.toThrow();
    spy.mockRestore();
  });
});
