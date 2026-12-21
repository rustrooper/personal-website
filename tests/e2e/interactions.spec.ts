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
  const link = page.locator("#intro .actions a").first();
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

test.describe("project links on touch screens", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });

  test("opens the case with one tap", async ({ page }) => {
    await page.goto("/");
    const link = page.locator("#projects a").nth(1);
    const href = await link.getAttribute("href");
    await link.tap();
    await expect(page).toHaveURL(href!);
  });
});
