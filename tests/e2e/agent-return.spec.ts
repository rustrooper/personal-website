import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 768, height: 640 } });

test("Agent Mode keeps its hover fill until the mouse leaves", async ({
  page,
}) => {
  await page.addInitScript(() => {
    addEventListener("pagereveal", () => {
      requestAnimationFrame(() => {
        const link = document.querySelector(".agent-link")!;
        Object.assign(window, {
          firstFill: getComputedStyle(link, "::before").opacity,
        });
      });
    });
  });
  await page.goto("/");
  const toggle = page.getByRole("switch", { name: "Agent Mode" });
  const fill = () =>
    toggle.evaluate((el) => getComputedStyle(el, "::before").opacity);
  await toggle.hover();
  await expect.poll(fill).toBe("0.06");
  for (const checked of [true, false]) {
    await toggle.click();
    await expect(toggle).toBeChecked({ checked });
    expect(await page.evaluate(() => Reflect.get(window, "firstFill"))).toBe(
      "0.06",
    );
    expect(await fill()).toBe("0.06");
    await page.mouse.move(10, 10);
    await expect.poll(fill).toBe("0");
    await toggle.hover();
    await expect.poll(fill).toBe("0.06");
  }
});

for (const path of ["/", "/projects/internal-portal/"]) {
  for (const back of [true, false]) {
    test(`return from ${path} via ${back ? "history" : "switch after reload"}`, async ({
      page,
    }) => {
      await page.goto(path);
      const entry = page.getByRole("switch", { name: "Agent Mode" });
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
      await expect(entry).not.toBeChecked();
      await entry.press(back ? "Enter" : "Space");
      await expect(page).toHaveURL("/agent/");
      await expect(entry).toBeChecked();
      if (back) await page.goBack();
      else {
        await page.reload();
        await expect(entry).toBeChecked();
        await entry.press("Space");
      }
      await expect(page).toHaveURL(path);
      await expect(entry).not.toBeChecked();
      await expect(entry).toBeFocused();
      await expect
        .poll(async () => Math.abs((await page.evaluate(() => scrollY)) - top))
        .toBeLessThanOrEqual(2);
    });
  }
}

test("reload after leaving Agent Mode does not restore stale focus or scroll", async ({
  page,
}) => {
  // Isolate scripted restoration from the browser's own reload behavior.
  await page.addInitScript(() => {
    history.scrollRestoration = "manual";
  });
  await page.goto("/projects/internal-portal/");
  const toggle = page.getByRole("switch", { name: "Agent Mode" });
  await page.keyboard.press("End");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  await toggle.click();
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(toggle).toBeFocused();

  await page.keyboard.press("Home");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.locator("h1").click();
  await expect(toggle).not.toBeFocused();
  await page.reload();
  // Let the pageshow callback and its scheduled focus restoration finish.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await expect(toggle).not.toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test.describe("touch", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 768, height: 1024 },
    reducedMotion: "reduce",
  });

  test("the touch switch animates both ways even with reduced motion", async ({
    page,
  }) => {
    await page.goto("/projects/internal-portal/");
    const toggle = page.getByRole("switch", { name: "Agent Mode" });
    const indicator = toggle.locator(".agent-indicator");
    const expectSlide = async (target: number) => {
      await expect(indicator).toHaveCSS("animation-name", "agent-track");
      await expect
        .poll(() =>
          indicator.evaluate((node) => {
            const thumb = getComputedStyle(node, "::after");
            return {
              animation: thumb.animationName,
              duration: thumb.animationDuration,
              x: new DOMMatrixReadOnly(thumb.transform).m41,
            };
          }),
        )
        .toEqual({ animation: "agent-slide", duration: "0.16s", x: target });
    };
    await expect(indicator).toBeVisible();
    await expect(indicator).toHaveCSS("animation-name", "none");
    await toggle.tap();
    await expect(toggle).toBeChecked();
    await expect(indicator).toBeVisible();
    await expectSlide(12);
    await toggle.tap();
    await expect(page).toHaveURL("/projects/internal-portal/");
    await expect(toggle).not.toBeChecked();
    await expectSlide(0);
  });
});

test("direct entry ignores a forged return URL", async ({ page }) => {
  await page.goto("/projects/internal-portal/");
  await page.goto("/agent/?return=https://outside.invalid/");
  const back = page.getByRole("switch", { name: "Agent Mode" });
  await expect(back).toHaveAttribute("href", "/");
  await back.click();
  await expect(page).toHaveURL("/");
});

test("direct entry after a previous visit does not reuse an old reading position", async ({
  page,
}) => {
  await page.goto("/projects/internal-portal/");
  await page.getByRole("switch", { name: "Agent Mode" }).click();
  await page.getByRole("switch", { name: "Agent Mode" }).click();
  await expect(page).toHaveURL("/projects/internal-portal/");
  await page.goto("/agent/");
  await expect(
    page.getByRole("switch", { name: "Agent Mode" }),
  ).toHaveAttribute("href", "/");
});

test("return skips the document's own fragment navigation", async ({
  page,
}) => {
  await page.goto("/projects/internal-portal/");
  await page.getByRole("switch", { name: "Agent Mode" }).click();
  await page.getByRole("link", { name: "Перейти к содержанию" }).press("Enter");
  await expect(page).toHaveURL("/agent/#content");
  await page.getByRole("switch", { name: "Agent Mode" }).click();
  await expect(page).toHaveURL("/projects/internal-portal/");
  await expect(page.getByRole("switch", { name: "Agent Mode" })).toBeFocused();
});

test("a new tab uses the ordinary home link", async ({ page, context }) => {
  await page.goto("/projects/internal-portal/");
  const tabPromise = context.waitForEvent("page");
  await page
    .getByRole("switch", { name: "Agent Mode" })
    .click({ modifiers: ["ControlOrMeta"] });
  const tab = await tabPromise;
  await tab.getByRole("switch", { name: "Agent Mode" }).click();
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
  await page.getByRole("switch", { name: "Agent Mode" }).click();
  await page.getByRole("switch", { name: "Agent Mode" }).click();
  await expect(page).toHaveURL("/projects/internal-portal/");
  await expect(page.getByRole("switch", { name: "Agent Mode" })).toBeFocused();
});

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? "with scripts" : "without scripts", () => {
    test.use({ javaScriptEnabled });
    test("@a11y the reserved bottom area keeps each keyboard target above the dock", async ({
      page,
    }) => {
      for (const width of [320, 767, 768]) {
        await page.setViewportSize({ width, height: 640 });
        for (const path of ["/", "/projects/internal-portal/", "/agent/"]) {
          await page.goto(path);
          const dock = page.locator(".agent-dock");
          await expect(dock).toBeVisible({ visible: width >= 768 });
          await expect(page.locator(".sheet")).toHaveCSS(
            "padding-bottom",
            width >= 768 ? "132px" : "48px",
          );
          const bottom = (await dock.boundingBox())?.y ?? 640;
          for (const action of await page
            .locator("a:visible,button:visible,summary:visible")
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
            if (!(await action.evaluate((el) => el.matches(".agent-link")))) {
              await expect
                .poll(async () => {
                  const box = (await action.boundingBox())!;
                  return Math.max(box.y + box.height + 6 - bottom, -box.y);
                })
                .toBeLessThanOrEqual(0);
            }
          }
        }
      }
    });
  });
}
