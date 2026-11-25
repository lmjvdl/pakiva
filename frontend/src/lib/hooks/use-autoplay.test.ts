import { renderHook } from "@testing-library/react";
import type { EmblaCarouselType } from "embla-carousel";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAutoplay } from "./use-autoplay";

function fakeEmbla(canScrollNext = true) {
  const root = document.createElement("div");
  const api = { canScrollNext: vi.fn(() => canScrollNext), scrollNext: vi.fn(), scrollTo: vi.fn(), rootNode: () => root };
  return { api, root, embla: api as unknown as EmblaCarouselType };
}

function stubMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: reduce }));
}

beforeEach(() => {
  vi.useFakeTimers();
  stubMotion(false);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useAutoplay", () => {
  it("advances on every interval", () => {
    const { api, embla } = fakeEmbla();
    renderHook(() => useAutoplay(embla, 1000));
    vi.advanceTimersByTime(3100);
    expect(api.scrollNext).toHaveBeenCalledTimes(3);
  });

  it("wraps back to the first slide at the end", () => {
    const { api, embla } = fakeEmbla(false);
    renderHook(() => useAutoplay(embla, 1000));
    vi.advanceTimersByTime(1000);
    expect(api.scrollNext).not.toHaveBeenCalled();
    expect(api.scrollTo).toHaveBeenCalledWith(0);
  });

  it("pauses while hovered or touched and resumes afterwards", () => {
    const { api, root, embla } = fakeEmbla();
    renderHook(() => useAutoplay(embla, 1000));
    root.dispatchEvent(new Event("pointerenter"));
    vi.advanceTimersByTime(3000);
    expect(api.scrollNext).not.toHaveBeenCalled();
    root.dispatchEvent(new Event("pointerleave"));
    vi.advanceTimersByTime(1000);
    expect(api.scrollNext).toHaveBeenCalledTimes(1);
    root.dispatchEvent(new Event("pointerdown"));
    vi.advanceTimersByTime(2000);
    expect(api.scrollNext).toHaveBeenCalledTimes(1);
  });

  it("does nothing for visitors who prefer reduced motion", () => {
    stubMotion(true);
    const { api, embla } = fakeEmbla();
    renderHook(() => useAutoplay(embla, 1000));
    vi.advanceTimersByTime(5000);
    expect(api.scrollNext).not.toHaveBeenCalled();
  });

  it("stops the timer on unmount", () => {
    const { api, embla } = fakeEmbla();
    const { unmount } = renderHook(() => useAutoplay(embla, 1000));
    unmount();
    vi.advanceTimersByTime(5000);
    expect(api.scrollNext).not.toHaveBeenCalled();
  });
});
