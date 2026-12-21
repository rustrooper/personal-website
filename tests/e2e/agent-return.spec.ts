import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 768, height: 640 } });

for (const path of ["/", "/projects/internal-portal/"]) {
  for (const back of [true, false]) {
    test(`return from ${path} via ${back ? "history" : "link after reload"}`, async ({
      page,
    }) => {
      await page.goto(path);
      const entry = page.getByRole("link", { name: "Agent Mode" });
      const last = page.locator("main a").last();
      await last.focus();
      await expect(last).toBeInViewport({ ratio: 1 });
      expect(
        (await last.boundingBox())!.y + (await last.boundingBox())!.height,
      ).toBeLessThanOrEqual(
        (await page.locator(".agent-dock").boundingBox())!.y,
      );
      await page.keyboard.press("Tab");
      await expect(entry).toBeFocused();
      await expect(entry).toHaveCSS("outline-style", "solid");
      const top = await page.evaluate(() => scrollY);
      await entry.press("Enter");
      await expect(page).toHaveURL("/agent/");
      await expect(page.locator(".agent-link")).toHaveCount(0);
      if (back) await page.goBack();
      else {
        await page.reload();
        await page
          .getByRole("link", { name: "Вернуться к сайту" })
          .press("Enter");
      }
      await expect(page).toHaveURL(path);
      await expect(entry).toBeFocused();
      await expect
        .poll(async () => Math.abs((await page.evaluate(() => scrollY)) - top))
        .toBeLessThanOrEqual(2);
    });
  }
}

test("direct entry ignores a forged return URL", async ({ page }) => {
  await page.goto("/projects/internal-portal/");
  await page.goto("/agent/?return=https://outside.invalid/");
  const back = page.getByRole("link", { name: "Вернуться к сайту" });
  await expect(back).toHaveAttribute("href", "/");
  await back.click();
  await expect(page).toHaveURL("/");
});

test("direct entry after a previous visit does not reuse an old reading position", async ({
  page,
}) => {
  await page.goto("/projects/internal-portal/");
  await page.getByRole("link", { name: "Agent Mode" }).click();
  await page.getByRole("link", { name: "Вернуться к сайту" }).click();
  await expect(page).toHaveURL("/projects/internal-portal/");
  await page.goto("/agent/");
  await expect(
    page.getByRole("link", { name: "Вернуться к сайту" }),
  ).toHaveAttribute("href", "/");
});

test("return skips the document's own fragment navigation", async ({
  page,
}) => {
  await page.goto("/projects/internal-portal/");
  await page.getByRole("link", { name: "Agent Mode" }).click();
  await page.getByRole("link", { name: "Перейти к содержанию" }).press("Enter");
  await expect(page).toHaveURL("/agent/#content");
  await page.getByRole("link", { name: "Вернуться к сайту" }).click();
  await expect(page).toHaveURL("/projects/internal-portal/");
  await expect(page.getByRole("link", { name: "Agent Mode" })).toBeFocused();
});

test("a new tab uses the ordinary home link", async ({ page, context }) => {
  await page.goto("/projects/internal-portal/");
  const tabPromise = context.waitForEvent("page");
  await page
    .getByRole("link", { name: "Agent Mode" })
    .click({ modifiers: ["ControlOrMeta"] });
  const tab = await tabPromise;
  await tab.getByRole("link", { name: "Вернуться к сайту" }).click();
  await expect(tab).toHaveURL("/");
  await expect(page).toHaveURL("/projects/internal-portal/");
  await tab.close();
});

test("portfolio navigation and focus remain safe when storage is forbidden", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
  });
  await page.goto("/projects/internal-portal/");
  await page.getByRole("link", { name: "Agent Mode" }).click();
  await page.getByRole("link", { name: "Вернуться к сайту" }).click();
  await expect(page).toHaveURL("/projects/internal-portal/");
  await expect(page.getByRole("link", { name: "Agent Mode" })).toBeFocused();
});

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? "with scripts" : "without scripts", () => {
    test.use({ javaScriptEnabled });
    test("@a11y the reserved bottom area keeps each keyboard target above the dock", async ({
      page,
    }) => {
      for (const width of [320, 768]) {
        await page.setViewportSize({ width, height: 640 });
        for (const path of ["/", "/projects/internal-portal/"]) {
          await page.goto(path);
          for (const action of await page
            .locator("a:visible,button:visible")
            .all()) {
            await page.keyboard.press("Tab");
            await expect(action).toBeFocused();
            if (await action.evaluate((el) => el.matches(".actions a"))) {
              const label = action.locator(".action-label");
              await expect(action).toHaveCSS("outline-style", "none");
              await expect(label).toHaveCSS("outline-style", "solid");
              await expect(label).toHaveCSS("outline-width", "2px");
              await expect(label).toHaveCSS("outline-offset", "4px");
              const target = (await action.boundingBox())!;
              const content = (await label.boundingBox())!;
              expect(target.height).toBeGreaterThanOrEqual(44);
              expect(content.height).toBeLessThan(target.height);
            } else {
              await expect(action).toHaveCSS("outline-style", "solid");
            }
            if ((await action.getAttribute("data-agent-entry")) === null) {
              await expect
                .poll(async () => {
                  const box = (await action.boundingBox())!;
                  const dock = (await page
                    .locator(".agent-dock")
                    .boundingBox())!;
                  return Math.max(box.y + box.height + 6 - dock.y, -box.y);
                })
                .toBeLessThanOrEqual(0);
            }
          }
        }
      }
    });
  });
}
