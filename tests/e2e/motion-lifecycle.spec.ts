import { expect, test } from "@playwright/test";

test("five returns and preference changes restore home effects once", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const root = page.locator("html");
  const caret = page.locator(".ending");
  await expect(root).toHaveClass(/\blenis\b/);
  await expect(caret).toHaveAttribute("data-running", "");
  for (const hidden of [true, false]) {
    await page.evaluate((hidden) => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: hidden,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
    if (hidden) {
      await expect(root).not.toHaveClass(/\blenis\b/);
      await expect(caret).not.toHaveAttribute("data-running", "");
    } else {
      await expect(root).toHaveClass(/\blenis\b/);
      await expect(caret).toHaveAttribute("data-running", "");
    }
  }
  await page.locator(".caret-pause").click();
  for (let count = 0; count < 5; count++) {
    await page.locator("#projects a").nth(1).press("Enter");
    await expect(root).not.toHaveClass(/\blenis\b/);
    await expect(caret).toHaveCount(0);
    await page.goBack();
    await expect(root).toHaveClass(/\blenis\b/);
    await expect(page.locator(".caret-pause")).toHaveAccessibleName(
      "Продолжить анимацию",
    );
    await expect(caret).not.toHaveAttribute("data-running", "");
  }
  await page.locator(".caret-pause").press("Enter");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(root).not.toHaveClass(/\blenis\b/);
  await expect(page.locator(".caret-pause")).toBeVisible();
  await expect(caret).toHaveAttribute("data-running", "");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(root).toHaveClass(/\blenis\b/);
  await expect(caret).toHaveAttribute("data-running", "");
});
