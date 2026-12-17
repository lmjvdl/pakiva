import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { applyPreference, readPreference, setPreference } from "./theme";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
});
afterEach(() => vi.unstubAllGlobals());

describe("theme preference", () => {
  it("is light by default, even when the operating system prefers dark", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("dark"), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    expect(readPreference()).toBe("light");
    expect(applyPreference(readPreference())).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("turns dark only when the visitor chooses it, and persists the choice", () => {
    setPreference("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(readPreference()).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    setPreference("light");
    expect(readPreference()).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
