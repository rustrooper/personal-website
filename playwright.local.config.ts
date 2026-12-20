import { defineConfig } from "@playwright/test";
import releaseConfig from "./playwright.config.ts";
import { LOCAL_SITE_URL } from "./src/lib/site-url.ts";

export default defineConfig({
  ...releaseConfig,
  metadata: { local: true },
  outputDir: "./reports/playwright-local-results",
  reporter: [
    ["list"],
    ["html", { outputFolder: "reports/playwright-local", open: "never" }],
  ],
  webServer: {
    command:
      "pnpm exec astro preview --host 127.0.0.1 --port 4321 --outDir dist-local",
    url: LOCAL_SITE_URL,
    reuseExistingServer: false,
  },
});
