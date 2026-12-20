import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

// https://playwright.dev/docs/accessibility-testing
export function createAxeBuilder(page: Page) {
  return new AxeBuilder({ page }).withTags([
    "wcag2a",
    "wcag2aa",
    "wcag21a",
    "wcag21aa",
    "wcag22aa",
  ]);
}
