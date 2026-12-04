import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

vi.mock("server-only", () => ({}));

process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
process.env.NEXT_PUBLIC_SITE_NAME = "Test";
process.env.NEXT_PUBLIC_API_URL = "http://localhost:8000/api";
process.env.NEXT_PUBLIC_MEDIA_URL = "http://localhost:8000";
process.env.API_INTERNAL_URL = "http://localhost:8000/api";
process.env.REVALIDATE_SECONDS = "60";
process.env.PRODUCTS_PAGE_SIZE = "20";
process.env.ACCESS_COOKIE_MAX_AGE = "900";
process.env.REFRESH_COOKIE_MAX_AGE = "1209600";

// jsdom has no matchMedia; default to a desktop-sized viewport.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: true, media: query, onchange: null,
    addEventListener: () => undefined, removeEventListener: () => undefined,
    addListener: () => undefined, removeListener: () => undefined, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}
