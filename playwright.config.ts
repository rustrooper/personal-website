import { defineConfig } from "@playwright/test";
import { LOCAL_SITE_URL } from "./src/lib/site-url.ts";

// https://playwright.dev/docs/test-configuration
// https://playwright.dev/docs/test-webserver
export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./reports/playwright-release-results",
  reporter: [
    ["list"],
    ["html", { outputFolder: "reports/playwright-release", open: "never" }],
  ],
  use: {
    baseURL: LOCAL_SITE_URL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  webServer: {
    command:
      "pnpm exec astro preview --host 127.0.0.1 --port 4321 --outDir dist",
    url: LOCAL_SITE_URL,
    reuseExistingServer: false,
  },
});
