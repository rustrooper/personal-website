import { defineConfig } from "@playwright/test";
import localConfig from "./playwright.local.config.ts";
export default defineConfig({
  ...localConfig,
  use: { ...localConfig.use, baseURL: "http://127.0.0.1:4322/" },
  webServer: {
    command:
      "pnpm exec astro preview --host 127.0.0.1 --port 4322 --outDir dist-local",
    url: "http://127.0.0.1:4322/",
    reuseExistingServer: true,
  },
});
