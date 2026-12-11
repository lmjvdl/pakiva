import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useTimeLeft } from "./use-time-left";

describe("useTimeLeft", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("counts down each second and stops at zero", () => {
    const endsAt = new Date(Date.now() + 2500).toISOString();
    const { result } = renderHook(() => useTimeLeft(endsAt));
    expect(result.current).toBe(2500);
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current).toBe(1500);
    act(() => void vi.advanceTimersByTime(5000));
    expect(result.current).toBe(0);
  });
});
