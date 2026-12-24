import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useListScroll } from "./use-list-scroll";

const scrollTo = vi.fn();
const scrollBy = (top: number) => {
  Object.defineProperty(window, "scrollY", { value: top, configurable: true });
  window.dispatchEvent(new Event("scroll"));
};
const leaveListAt = (top: number) => {
  const { unmount } = renderHook(() => useListScroll(true));
  scrollBy(top);
  unmount();
  scrollBy(0);
  scrollTo.mockClear();
};

describe("useListScroll", () => {
  beforeEach(() => {
    sessionStorage.clear();
    scrollTo.mockClear();
    vi.stubGlobal("scrollTo", scrollTo);
    window.history.replaceState(null, "", "/admin/products?page=2");
  });

  it("returns to the position the list was left at, once, after the rows arrive", () => {
    leaveListAt(900);
    const { rerender } = renderHook(({ ready }) => useListScroll(ready), { initialProps: { ready: false } });
    expect(scrollTo).not.toHaveBeenCalled();
    rerender({ ready: true });
    rerender({ ready: false });
    rerender({ ready: true });
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 900, behavior: "instant" });
  });

  it("starts at the top on another page, filter or list", () => {
    leaveListAt(900);
    window.history.replaceState(null, "", "/admin/products?page=3");
    renderHook(() => useListScroll(true));
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
