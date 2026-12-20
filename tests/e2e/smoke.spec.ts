import { expect, test } from "@playwright/test";
import { createAxeBuilder } from "./axe.ts";

test("serves Russian static HTML with the default palette", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );

  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(28, 25, 23)",
  );
});

test("@a11y homepage has no automatically detected WCAG A/AA violations", async ({
  page,
}) => {
  await page.goto("/");

  const results = await createAxeBuilder(page).analyze();
  expect(results.violations).toEqual([]);
});
