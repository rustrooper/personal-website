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

test("dropdown overlays the page and closes on outside tap or focus", async ({
  page,
}) => {
  await page.goto("/");
  const menu = page.locator("#menu");
  const button = page.locator("nav button");
  const heading = page.locator("h1");
  for (const size of [100, 200]) {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addStyleTag({ content: `html { font-size: ${size}% }` });
    const initial = await heading.boundingBox();
    await button.tap();
    await expect(menu).toBeInViewport({ ratio: 1 });
    await expect(menu).toHaveCSS("transform", "none");
    expect(await heading.boundingBox()).toEqual(initial);
    const bounds = (await menu.boundingBox())!;
    expect(bounds.x).toBe((await button.boundingBox())!.x);
    expect(bounds.y).toBeLessThan(initial!.y + initial!.height);
    expect(bounds.width).toBeLessThanOrEqual(200);
    await page.touchscreen.tap(10, 180);
    await expect(menu).toBeHidden();
  }
  await button.press("Space");
  await menu.getByRole("link").last().press("Tab");
  await expect(page.locator(".palette button")).toBeFocused();
  await expect(menu).toBeHidden();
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
