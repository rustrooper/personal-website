import { expect, test } from "@playwright/test";
import { createAxeBuilder } from "./axe.ts";

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

test("mobile disclosure supports Tab, Escape, tap and a wide viewport", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation");
  const button = nav.getByRole("button");
  const home = nav.getByRole("link", { name: "Главная" });
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Перейти к содержанию" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("header > a")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(home).toBeFocused();
  await expect(home).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await expect(home).toBeHidden();
  await button.tap();
  await expect(home).toBeVisible();
  await button.tap();
  await expect(button).toBeFocused();
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(button).toBeHidden();
  await expect(home).toBeVisible();
});

test("@a11y expanded navigation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть меню/ }).tap();
  expect((await createAxeBuilder(page).analyze()).violations).toEqual([]);
});

test.describe("static navigation", () => {
  test.use({ javaScriptEnabled: false });
  test("skip and menu links are usable without scripts", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation");
    await expect(nav.getByRole("link")).toHaveCount(2);
    await expect(nav.getByRole("button")).toHaveCount(0);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
  });
});
