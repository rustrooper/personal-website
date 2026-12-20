/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";

// https://docs.astro.build/en/guides/testing/#vitest
export default getViteConfig({
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
  },
});
