import { expect, test } from "@playwright/test";

test("monogram press and standard links respond without changing layout", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const stamp = page.locator(".stamp");
  const mark = stamp.locator("span");
  await expect(mark).toHaveCSS("transition-duration", "0.12s, 0.12s");
  const original = await mark.boundingBox();
  await stamp.hover();
  await page.mouse.down();
  await expect(mark).toHaveCSS("box-shadow", "none");
  expect((await mark.boundingBox())!.y - original!.y).toBeCloseTo(3, 0);
  await page.mouse.move(150, 100);
  await page.mouse.up();
  await expect
    .poll(async () => (await mark.boundingBox())!.y)
    .toBeCloseTo(original!.y, 0);
  const link = page.locator("#contacts p a");
  await link.scrollIntoViewIfNeeded();
  const bounds = await link.boundingBox();
  await link.focus();
  await expect(link).toHaveCSS("transition-duration", "0.15s");
  expect(await link.boundingBox()).toEqual(bounds);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await stamp.hover();
  await page.mouse.down();
  expect(await mark.boundingBox()).toEqual(original);
  await page.mouse.move(150, 100);
  await page.mouse.up();
});

test("Telegram key presses once without moving its link or the next section", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const link = page.getByRole("link", { name: "Написать в Telegram" });
  const key = link.locator(".action-label");
  const icon = key.locator(".key-icon");
  const projects = page.locator("#projects");
  const target = await link.boundingBox();
  const initial = await key.boundingBox();
  const neighbor = await projects.boundingBox();
  const iconStyle = (property: string) =>
    icon.evaluate(
      (node, property) =>
        getComputedStyle(node, "::after").getPropertyValue(property),
      property,
    );
  async function expectRainbow() {
    await expect(key).toHaveCSS("animation-name", "key-press, rainbow-slide");
    await expect(key).toHaveCSS("animation-duration", "0.38s, 0.6s");
    await expect.poll(() => iconStyle("animation-name")).toBe("rainbow-slide");
    await expect.poll(() => iconStyle("animation-duration")).toBe("0.6s");
    await expect.poll(() => iconStyle("mask-image")).not.toBe("none");
  }
  async function expectRainbowRestored() {
    await expect
      .poll(() =>
        key.evaluate((node) => node.getAnimations({ subtree: true }).length),
      )
      .toBe(0);
    await expect(key).toHaveCSS("background-position", "100% 0px");
    await expect.poll(() => iconStyle("background-position")).toBe("100% 0px");
  }
  async function pressAndCancel() {
    // Leave the stable hit area by two pixels to avoid starting a link drag.
    const x = target!.x + target!.width / 2;
    const bottom = target!.y + target!.height;
    await page.mouse.move(x, bottom - 1);
    await page.mouse.down();
    await expect(key).toHaveCSS("box-shadow", "none");
    expect((await key.boundingBox())!.y - initial!.y).toBeCloseTo(3);
    expect(await link.boundingBox()).toEqual(target);
    expect(await projects.boundingBox()).toEqual(neighbor);
    await page.mouse.move(x, bottom + 1);
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await expect(key).not.toHaveCSS("box-shadow", "none");
    await expect.poll(() => key.boundingBox()).toEqual(initial);
  }

  await link.hover();
  await expectRainbow();
  await expect(key).toHaveCSS("animation-iteration-count", "1, 1");
  await expect(link).toHaveAccessibleName("Написать в Telegram");
  await expectRainbowRestored();
  await pressAndCancel();

  await projects.locator("a").first().press("Shift+Tab");
  await expect(link).toBeFocused();
  await expect(key).toHaveCSS("outline-style", "solid");
  await expectRainbow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expectRainbow();
  await projects.locator("a").first().focus();
  await link.hover();
  await expectRainbow();
  await expectRainbowRestored();
  await pressAndCancel();
});

test("project link border animates on hover and keyboard focus without moving the list", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const links = page.locator("#projects a");
  const link = links.first();
  const arrow = link.locator("svg.arrow");
  await link.scrollIntoViewIfNeeded();
  const positions = () =>
    links.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()),
    );
  const initial = await positions();
  const borderStyle = (property: string) =>
    link.evaluate(
      (node, property) =>
        getComputedStyle(node, "::after").getPropertyValue(property),
      property,
    );
  const angle = () => borderStyle("--project-border-angle");
  const arrowOffset = () =>
    arrow.evaluate((node) => {
      const icon = node.getBoundingClientRect();
      const pill = node.closest("a")!.getBoundingClientRect();
      const opticalOffset = parseFloat(
        getComputedStyle(node.parentElement!).top,
      );
      return Math.abs(
        icon.top +
          icon.height / 2 -
          (pill.top + pill.height / 2) -
          opticalOffset,
      );
    });
  const capOffset = await link.evaluate((node) => {
    if (
      !CSS.supports("text-box-trim", "trim-both") ||
      !CSS.supports("text-box-edge", "cap alphabetic")
    )
      return null;

    const title = node.querySelector<HTMLElement>("[data-title]")!;
    const style = getComputedStyle(title);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const metrics = context.measureText("Н");
    const range = document.createRange();
    range.selectNodeContents(title);
    const text = range.getBoundingClientRect();
    const baseline =
      text.top +
      (text.height +
        metrics.fontBoundingBoxAscent -
        metrics.fontBoundingBoxDescent) /
        2;
    const pill = node.getBoundingClientRect();
    return Math.abs(
      baseline -
        metrics.actualBoundingBoxAscent / 2 -
        (pill.top + pill.height / 2),
    );
  });
  if (capOffset !== null) expect(capOffset).toBeLessThan(0.75);

  expect(
    await links.evaluateAll((nodes) =>
      nodes.map((node) =>
        getComputedStyle(node).getPropertyValue("--glow-color"),
      ),
    ),
  ).toEqual(["#10b391", "#f38729", "#5277d7"]);
  await expect.poll(() => borderStyle("animation-name")).toBe("none");
  await expect.poll(() => borderStyle("opacity")).toBe("0");
  await expect(arrow).toHaveCSS("rotate", "-45deg");
  expect(await arrowOffset()).toBeLessThan(0.5);
  await link.hover();
  await expect
    .poll(() => borderStyle("background-image"))
    .toMatch(/conic-gradient.*rgb\(16,\s*179,\s*145\)/);
  await expect.poll(() => borderStyle("background-origin")).toBe("border-box");
  await expect.poll(() => borderStyle("background-repeat")).toBe("no-repeat");
  await expect.poll(() => borderStyle("mask-composite")).toContain("exclude");
  await expect.poll(() => borderStyle("border-top-width")).toBe("2px");
  await expect.poll(() => borderStyle("opacity")).toBe("1");
  await expect.poll(() => borderStyle("animation-duration")).toBe("4s");
  await expect
    .poll(() => borderStyle("animation-iteration-count"))
    .toBe("infinite");
  const start = await angle();
  await expect.poll(angle).not.toBe(start);
  await expect(arrow).toHaveCSS("rotate", "0deg");
  expect(await arrowOffset()).toBeLessThan(0.5);
  expect(
    await links
      .nth(1)
      .evaluate((node) => getComputedStyle(node, "::after").animationName),
  ).toBe("none");
  expect(await positions()).toEqual(initial);

  await page.mouse.move(0, 0);
  await expect.poll(() => borderStyle("animation-name")).toBe("none");
  await expect.poll(() => borderStyle("opacity")).toBe("0");
  await expect(arrow).toHaveCSS("rotate", "-45deg");
  await page.keyboard.press("Tab");
  await link.focus();
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS("outline-style", "solid");
  await expect.poll(() => borderStyle("animation-duration")).toBe("4s");
  await expect.poll(() => borderStyle("opacity")).toBe("1");
  await expect(arrow).toHaveCSS("rotate", "0deg");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => borderStyle("animation-duration")).toBe("4s");
  await expect
    .poll(() => borderStyle("animation-iteration-count"))
    .toBe("infinite");
  await expect
    .poll(() => borderStyle("background-image"))
    .toMatch(/conic-gradient/);
  const reducedStart = await angle();
  await expect.poll(angle).not.toBe(reducedStart);
  await expect(arrow).toHaveCSS("translate", "2px");
  await expect(arrow).toHaveCSS("rotate", "0deg");
  await expect(link).toHaveCSS("outline-style", "solid");
  const href = await link.getAttribute("href");
  await link.press("Enter");
  await expect(page).toHaveURL(href!);
});

test("contact keys lift and press inside a stationary target", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const key = page.locator("#contacts summary");
  const face = key.locator(".face");
  await key.scrollIntoViewIfNeeded();
  const bounds = await key.boundingBox();
  expect(bounds).toMatchObject({ width: 48, height: 48 });
  await key.hover();
  await expect(face).toHaveCSS("translate", "0px -2px");
  await page.mouse.down();
  await expect(face).toHaveCSS("translate", "0px 3px");
  await expect(face).toHaveCSS("box-shadow", "none");
  expect(await key.boundingBox()).toEqual(bounds);
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await expect(face).toHaveCSS("translate", "0px -2px");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(face).toHaveCSS("translate", "none");
  await expect(face).toHaveCSS("transition-duration", "0s");
});

test.describe("links on touch screens", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });

  test("opens Telegram with one tap on the plane", async ({ page }, info) => {
    test.skip(!info.config.metadata.local, "Local contact data");
    await page.goto("/");
    const link = page.getByRole("link", { name: "Написать в Telegram" });
    const href = await link.getAttribute("href");
    await page.route(href!, (route) =>
      route.fulfill({ contentType: "text/html", body: "Telegram" }),
    );
    await link.locator(".key-icon").tap();
    await expect(page).toHaveURL(href!);
  });

  test("tapping the Telegram contact key follows the profile link", async ({
    page,
  }, info) => {
    test.skip(!info.config.metadata.local, "Local contact data");
    const url = "https://t.me/simonovDD";
    await page.route(url, (route) =>
      route.fulfill({ contentType: "text/html", body: "Telegram" }),
    );
    await page.goto("/");
    await page.getByRole("link", { name: /Telegram · @simonovDD/ }).tap();
    await expect(page).toHaveURL(url);
  });

  test("email address and copy icon have separate touch targets", async ({
    page,
  }, info) => {
    test.skip(!info.config.metadata.local, "Local contact data");
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          async writeText(value: string) {
            Object.assign(window, { copied: value });
          },
        },
      });
      // Capture the native link activation without launching a mail client.
      document.addEventListener("click", (event) => {
        if (!(event.target instanceof Element)) return;
        const link = event.target.closest("a");
        if (link?.protocol === "mailto:") {
          event.preventDefault();
          Object.assign(window, { mailto: link.href });
        }
      });
    });
    await page.goto("/");
    const row = page.locator("#contacts .email");
    const envelope = page.locator("#contacts summary");
    await envelope.tap();
    await expect(row).toBeVisible();
    const address = row.locator(".address");
    const email = await address.textContent();
    await address.tap();
    expect(await page.evaluate(() => Reflect.get(window, "mailto"))).toBe(
      "mailto:" + email,
    );
    expect(
      await page.evaluate(() => Reflect.get(window, "copied")),
    ).toBeUndefined();
    await row.getByRole("button").tap();
    await expect(row.getByRole("status")).toHaveText("Скопировано");
    expect(await page.evaluate(() => Reflect.get(window, "copied"))).toBe(
      email,
    );
    await envelope.tap();
    await expect(row).toBeHidden();
  });

  test("opens the case with one tap", async ({ page }) => {
    await page.goto("/");
    const link = page.locator("#projects a").nth(1);
    const href = await link.getAttribute("href");
    await link.tap();
    await expect(page).toHaveURL(href!);
  });
});
