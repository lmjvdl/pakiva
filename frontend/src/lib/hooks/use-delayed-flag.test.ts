import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDelayedFlag } from "./use-delayed-flag";

describe("useDelayedFlag", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("turns true only after the delay", () => {
    const { result } = renderHook(() => useDelayedFlag("a", 4000));
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(3999));
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe(true);
  });

  it("starts over when the key changes", () => {
    const { result, rerender } = renderHook(({ key }) => useDelayedFlag(key, 1000), { initialProps: { key: "a" as string | null } });
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current).toBe(true);
    rerender({ key: "b" });
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current).toBe(true);
  });

  it("stays false while inactive", () => {
    const { result } = renderHook(() => useDelayedFlag(null, 1000));
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current).toBe(false);
  });
});
