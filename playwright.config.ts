import { defineConfig, devices } from "@playwright/test";

const PORT = 3211;
/** `E2E_CHROMIUM` points to a browser already on the machine instead of the one Playwright downloads. */
/** Runs on the production build (`pnpm build` first) with a throwaway database filled with the demo text. */
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, locale: "fr-FR", launchOptions: { executablePath: process.env.E2E_CHROMIUM || undefined } },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testIgnore: /admin/ },
  ],
  webServer: {
    command: `tsx --conditions=react-server e2e/setup.ts && next start -p ${PORT}`,
    url: `http://localhost:${PORT}/robots.txt`,
    env: { DATABASE_PATH: "./data/e2e.db", SITE_URL: `http://localhost:${PORT}`, PRODUCTION: "false", ADMIN_LOGIN: "Testeuse", ADMIN_PASSWORD: "une-phrase-de-test" },
  },
});
