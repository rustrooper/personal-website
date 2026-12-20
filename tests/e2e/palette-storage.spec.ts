import { expect, test } from "@playwright/test";
import { paletteKey } from "../../src/lib/themes.ts";

test("the saved choice is applied on the first frame of a case and reload", async ({
  page,
}) => {
  await page.addInitScript(() => {
    requestAnimationFrame(function capture() {
      if (!document.body) return void requestAnimationFrame(capture);
      Object.assign(window, {
        firstPalette: {
          paper: getComputedStyle(document.body).backgroundColor,
          transitions: document.documentElement.getAnimations().length,
        },
      });
    });
  });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.locator(".palette button").press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(250, 241, 225)",
  );
  await page.emulateMedia({ colorScheme: "dark" });
  const paper = "rgb(38, 30, 24)";
  await expect(page.locator("body")).toHaveCSS("background-color", paper);
  await page.locator("#projects a").first().click();
  await expect(page.locator("article h1")).toBeVisible();
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect
      .poll(() => page.evaluate(() => Reflect.get(window, "firstPalette")))
      .toEqual({ paper, transitions: 0 });
    await expect(page.locator("#samples :checked")).toHaveValue("sepia");
  }
});

for (const failure of ["unknown", "read", "write"]) {
  test(`storage fallback: ${failure}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(
      ({ failure, key }) => {
        if (failure === "unknown" && localStorage.getItem(key) === null)
          localStorage.setItem(key, "unknown");
        if (failure === "read")
          Object.defineProperty(window, "localStorage", {
            get() {
              throw new DOMException("Blocked", "SecurityError");
            },
          });
        if (failure === "write")
          Storage.prototype.setItem = () => {
            throw new DOMException("Full", "QuotaExceededError");
          };
      },
      { failure, key: paletteKey },
    );
    await page.goto("/");
    const root = page.locator("html");
    await expect(root).toHaveAttribute("data-palette", "default");
    await page.locator(".palette button").press("Enter");
    await page.keyboard.press("ArrowLeft");
    await expect(root).toHaveAttribute("data-palette", "graphite");
    await page.reload();
    await expect(root).toHaveAttribute(
      "data-palette",
      failure === "unknown" ? "graphite" : "default",
    );
    expect(errors).toEqual([]);
  });
}

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });
  test("default follows the system without an inactive picker", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator(".palette")).toBeHidden();
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(28, 25, 23)",
    );
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(255, 255, 255)",
    );
  });
});
