export type ThemePreference = "system" | "light" | "dark";

const KEY = "theme";
const QUERY = "(prefers-color-scheme: dark)";

/** The visitor's explicit choice; anything else means "follow the operating system". */
export function readPreference(): ThemePreference {
  const stored = localStorage.getItem(KEY);
  return stored === "light" || stored === "dark" ? stored : "system";
}

/** Toggle the `dark` class (and the native color-scheme) for a preference. */
export function applyPreference(preference: ThemePreference): boolean {
  const dark = preference === "dark" || (preference === "system" && window.matchMedia(QUERY).matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  return dark;
}

export function setPreference(preference: ThemePreference): void {
  if (preference === "system") localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, preference);
  applyPreference(preference);
  window.dispatchEvent(new Event("themechange"));
}

/** Notify on preference changes (this tab, other tabs) and re-apply live when the OS theme flips while following the system. */
export function subscribeToTheme(onChange: () => void): () => void {
  const media = window.matchMedia(QUERY);
  const onSystemChange = () => {
    if (readPreference() === "system") applyPreference("system");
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
