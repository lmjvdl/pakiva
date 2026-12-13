import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { applyPreference, readPreference, setPreference, subscribeToTheme } from "./theme";

type Listener = () => void;

function mockSystemTheme(initialDark: boolean) {
  let dark = initialDark;
  const listeners = new Set<Listener>();
  vi.stubGlobal("matchMedia", () => ({
    get matches() { return dark; },
    addEventListener: (_: string, l: Listener) => listeners.add(l),
    removeEventListener: (_: string, l: Listener) => listeners.delete(l),
  }));
  return { flip: (next: boolean) => { dark = next; listeners.forEach((l) => l()); } };
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
});
afterEach(() => vi.unstubAllGlobals());

describe("theme preference", () => {
  it("first-time visitors get the operating system theme", () => {
    mockSystemTheme(true);
    expect(readPreference()).toBe("dark");
    mockSystemTheme(false);
    expect(readPreference()).toBe("light");
    expect(applyPreference("light")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("an explicit choice overrides the system and is persisted", () => {
    mockSystemTheme(true);
    setPreference("light");
    expect(localStorage.getItem("theme")).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    setPreference("dark");
    expect(readPreference()).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("re-applies live when the OS theme changes, but only until the visitor chooses", () => {
    const system = mockSystemTheme(false);
    const stop = subscribeToTheme(vi.fn());
    system.flip(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    setPreference("light");
    system.flip(false);
    system.flip(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    stop();
  });
});
