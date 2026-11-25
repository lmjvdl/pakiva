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
  it("follows a dark operating system by default, a light one otherwise", () => {
    mockSystemTheme(true);
    expect(readPreference()).toBe("system");
    expect(applyPreference("system")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    mockSystemTheme(false);
    expect(applyPreference("system")).toBe(false);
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

  it("'system' clears the saved choice and goes back to automatic", () => {
    mockSystemTheme(false);
    setPreference("dark");
    setPreference("system");
    expect(localStorage.getItem("theme")).toBeNull();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("re-applies live when the OS theme changes, but only while following the system", () => {
    const system = mockSystemTheme(false);
    const onChange = vi.fn();
    const stop = subscribeToTheme(onChange);
    system.flip(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    setPreference("light");
    system.flip(false);
    system.flip(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    stop();
  });
});
