export type ThemePreference = "light" | "dark";

const KEY = "theme";
const QUERY = "(prefers-color-scheme: dark)";

/** The saved choice, or the operating system's theme for a first-time visitor. */
export function readPreference(): ThemePreference {
  const stored = localStorage.getItem(KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia(QUERY).matches ? "dark" : "light";
}

/** Toggle the `dark` class (and the native color-scheme) for a theme. */
export function applyPreference(preference: ThemePreference): boolean {
  const dark = preference === "dark";
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  return dark;
}

export function setPreference(preference: ThemePreference): void {
  localStorage.setItem(KEY, preference);
  applyPreference(preference);
  window.dispatchEvent(new Event("themechange"));
}

/** Notify on theme changes (this tab, other tabs); a visitor who never chose keeps following the OS live. */
export function subscribeToTheme(onChange: () => void): () => void {
  const media = window.matchMedia(QUERY);
  const onSystemChange = () => {
    if (!localStorage.getItem(KEY)) applyPreference(readPreference());
    onChange();
  };
  window.addEventListener("themechange", onChange);
  window.addEventListener("storage", onChange);
  media.addEventListener("change", onSystemChange);
  return () => {
    window.removeEventListener("themechange", onChange);
    window.removeEventListener("storage", onChange);
    media.removeEventListener("change", onSystemChange);
  };
}
