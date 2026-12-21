import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: true,
  globalSetup: "./e2e/global-setup.ts",
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, channel: process.env.PW_CHANNEL || undefined, locale: "fa-IR", timezoneId: "Asia/Tehran" },
  webServer: { command: `npm run dev -- --port ${PORT}`, url: `http://localhost:${PORT}/admin/login`, reuseExistingServer: true, timeout: 180_000 },
});
