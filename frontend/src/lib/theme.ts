export type ThemePreference = "light" | "dark";

const KEY = "theme";

/** The visitor's saved choice; the site is light for everyone until they pick dark themselves (the OS theme is ignored). */
export function readPreference(): ThemePreference {
  return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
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

/** Notify on theme changes in this tab and in other tabs. */
export function subscribeToTheme(onChange: () => void): () => void {
  window.addEventListener("themechange", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("themechange", onChange);
    window.removeEventListener("storage", onChange);
  };
}
