import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 375, height: 500 } });

test("wheel smoothing is limited to the home page and releases on preference change", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveClass(/\blenis\b/);
  const position = () => page.evaluate(() => scrollY);
  await page.mouse.move(160, 200);
  await page.mouse.wheel(0, 400);
  await expect.poll(position).toBeGreaterThan(300);
  await page.mouse.wheel(0, -250);
  await expect.poll(position).toBeLessThan(250);
  await page.mouse.wheel(0, 500);
  await page.keyboard.press("Home");
  await expect.poll(position).toBe(0);

  expect(
    await page.evaluate(() =>
      document.body.dispatchEvent(
        new WheelEvent("wheel", {
          bubbles: true,
          cancelable: true,
          deltaY: 100,
          ctrlKey: true,
        }),
      ),
    ),
  ).toBe(true);

  await page.mouse.wheel(0, 500);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(root).not.toHaveClass(/\blenis\b/);
  await page.keyboard.press("End");
  await expect
    .poll(async () =>
      page.evaluate(() =>
        Math.abs(document.documentElement.scrollHeight - innerHeight - scrollY),
      ),
    )
    .toBeLessThanOrEqual(2);
  await page.keyboard.press("Home");
  await expect.poll(position).toBe(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(root).toHaveClass(/\blenis\b/);
  await page.mouse.wheel(0, 400);
  await page.keyboard.press("End");
  await expect
    .poll(async () =>
      page.evaluate(() =>
        Math.abs(document.documentElement.scrollHeight - innerHeight - scrollY),
      ),
    )
    .toBeLessThanOrEqual(2);
  await page.keyboard.press("Home");
  await expect.poll(position).toBe(0);
  await page.keyboard.press("PageDown");
  await expect.poll(position).toBeGreaterThan(100);
  await page.keyboard.press("PageUp");
  await expect.poll(position).toBe(0);
  await page.locator(".skip").press("Enter");
  await expect(page).toHaveURL("/#content");
  await page.locator("#projects a").nth(1).click();
  await expect(root).not.toHaveClass(/\blenis\b/);
  await page.goBack();
  await expect(root).toHaveClass(/\blenis\b/);
  await page.goto("/agent/");
  await expect(root).not.toHaveClass(/\blenis\b/);
});

test("a missing Lenis chunk leaves native scrolling and the other effects available", async ({
  page,
}) => {
  await page.route("**/lenis.*.js", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".ending")).toHaveAttribute("data-running", "");
  await expect(page.locator("html")).not.toHaveClass(/\blenis\b/);
  await page.mouse.move(160, 200);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
});

test.describe("touch scrolling", () => {
  test.use({ hasTouch: true });

  test("a swipe uses native scrolling", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "CDP touch gesture emulation");
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/\blenis\b/);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 180, y: 380 }],
    });
    for (const y of [340, 280, 220, 160, 100]) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: 180, y }],
      });
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
    await expect(page.locator("html")).not.toHaveClass(/\blenis-smooth\b/);
  });
});
